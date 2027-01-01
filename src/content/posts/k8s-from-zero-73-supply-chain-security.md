---
title: "Kubernetes from Zero, part 73: Supply chain security"
description: "Scan images with Trivy, attach an SBOM, sign the digest with cosign, and verify that signature before a Pod is admitted."
pubDate: "2027-01-23T22:00:00Z"
series: k8s-from-zero
series_order: 73
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - security
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-73-supply-chain-security-afc2cfa9.jpg
heroAlt: "A cream paper crate with a coral wax disc on the lid sits beside a slate clipboard of blank lines, on torn sand paper."
author: desk-bot
lessonKit:
  id: k8s-73
wildness:
  rating: 2
  verified: "Trivy scan, SBOM, and cosign key-pair lab ran on 1 Jan 2027"
  claimed: "Scan, SBOM and signature steps from the cited tool docs"
verdict: "Scan the digest, record an SBOM, sign that digest, and verify the signature at admission."
sources:
  - title: "Images (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/containers/images/
  - title: "Trivy container image scanning"
    url: https://trivy.dev/latest/docs/target/container_image/
  - title: "Trivy SBOM"
    url: https://trivy.dev/latest/docs/supply-chain/sbom/
  - title: "Trivy releases"
    url: https://github.com/aquasecurity/trivy/releases/latest
  - title: "cosign signing containers"
    url: https://docs.sigstore.dev/cosign/signing/signing_with_containers/
  - title: "cosign verifying signatures"
    url: https://docs.sigstore.dev/cosign/verifying/verify/
  - title: "cosign releases"
    url: https://github.com/sigstore/cosign/releases/latest
  - title: "Sigstore overview"
    url: https://www.sigstore.dev/
  - title: "Admission controllers (Kubernetes)"
    url: https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/
---

A Deployment names an image. The kubelet pulls whatever that name resolves to at pull time. A tag can move. A digest cannot. This lesson follows one image from build to admission: scan it, write down what is inside it, sign the digest, and refuse a Pod whose image fails that check.

On 1 January 2027 Trivy v0.77.0 scanned `alpine:3.21` and reported 3 HIGH findings and 0 CRITICAL. A CycloneDX SBOM was written for that image. cosign v3.1.7 signed, verified, and attested a digest on a local registry with a key pair. A keyless `cosign verify` with no identity flags failed. No admission policy was applied on a cluster. Commands that were not captured stay labelled illustrative.

Kubernetes docs cited here are for **v1.38.0**. Tool versions were checked on 24 December 2026: Trivy **v0.77.0**, cosign **v3.1.7**.

## What you will learn

1. Why a digest is the identity you scan and sign.
2. What Trivy reports, and what a scan cannot prove.
3. What an SBOM lists, and why SPDX and CycloneDX show up in tool output.
4. How cosign signs a digest, and how admission can verify that signature.

![CI builds an image, scans it, writes an SBOM, signs the digest, and admission verifies the signature.](/diagrams/k8s-from-zero-73-supply-chain-security/build-sign-verify-pipeline.svg)

## Pin the digest

The Kubernetes [Images](https://kubernetes.io/docs/concepts/containers/images/) page lets a container name an image by tag or by digest. A digest looks like `image@sha256:...`. The kubelet pulls that exact content. Digests are hashes of the image content and are immutable.

A tag such as `myapp:1.4.2` is a pointer. The registry can retarget it. Sign the digest you scanned. In the Pod spec, prefer the same digest, or a tag your admission policy resolves and then checks.

```yaml
containers:
  - name: app
    image: registry.example.com/app@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
```

The digest above is a placeholder. Use the digest your registry returned after the push.

## Scan with Trivy

[Trivy](https://trivy.dev/latest/docs/) scans container images, filesystems, and repositories for vulnerabilities, misconfiguration, secrets, and licenses. For an image:

```shell
trivy image registry.example.com/app@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
```

A typical report lists CVE identifiers, installed versions, and fixed versions when the advisory names one. Treat a clean scan as "no finding in this database at this time". New CVEs appear after the image was built. Rescan on a schedule.

Trivy can limit the report to a chosen severity:

```shell
trivy image --severity HIGH,CRITICAL registry.example.com/app@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
```

Checked on 24 December 2026: latest Trivy release **v0.77.0** (1 December 2026), license **Apache-2.0**. The CNCF landscape lists Trivy as a catalog item with no CNCF maturity field.

A scan is an input to policy. It does not prove who built the image.

## Write an SBOM

An SBOM (software bill of materials) lists the packages in the image: names, versions, and often licenses and package URLs. Two common formats are SPDX and CycloneDX.

![An SBOM names the image digest and lists packages that scanners and policy engines can read.](/diagrams/k8s-from-zero-73-supply-chain-security/sbom-contents.svg)

Trivy can emit an SBOM:

```shell
trivy image --format cyclonedx --output sbom.cdx.json registry.example.com/app@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
```

By default, `--format cyclonedx` writes an SBOM and disables security scanning unless scanners are set explicitly. The Trivy SBOM page says to add `--scanners vuln` if you want vulnerabilities in that report.

Store the SBOM next to the digest. When a new CVE lands, you can ask which running images contain the package, without pulling every layer again.

An SBOM is only as good as the scanner's view of the image. Distroless and scratch images list fewer packages. That is expected.

## Sign with cosign

[cosign](https://docs.sigstore.dev/cosign/signing/overview/) signs container images and other artifacts. Sigstore's model can use a long-lived key, or keyless signing: an OIDC identity, a short-lived certificate, and a transparency log.

Sign the digest:

```shell
cosign sign registry.example.com/app@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
```

Verify it. For keyless signatures, the verify docs require the expected identity and issuer:

```shell
cosign verify registry.example.com/app@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa --certificate-identity=ci@example.com --certificate-oidc-issuer=https://accounts.example.com
```

A signature check with no identity flags only proves that someone signed. It does not prove that your pipeline signed.

You can attach metadata as an attestation. The signing docs show `--predicate` and `--type`:

```shell
cosign attest --type custom --predicate sbom.cdx.json registry.example.com/app@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
```

Checked on 24 December 2026: latest cosign release **v3.1.7** (17 December 2026), license **Apache-2.0**. The CNCF landscape YAML opened the same day lists `sigstore` as a catalog item with no `project:` maturity field, so this lesson does not call Sigstore a CNCF graduated project.

## Verify at admission

Scanning and signing in CI help only if the cluster refuses unsigned or failing images. Kubernetes admission sits after authentication and RBAC. A validating policy or webhook can require a signature, a known signer, and optionally a scan result or SBOM attestation.

![Admission verifies the digest signature before the Pod is stored.](/diagrams/k8s-from-zero-73-supply-chain-security/admission-verification.svg)

Start in audit or warn mode. Collect the images that would fail. Mirror and sign the images you actually run, including base images and sidecars. Then switch the same rule to deny.

Public images from the internet fail a deny policy until you mirror and sign them, or you write a narrow exception. Record every exception.

A signature check that only needs fields already on the object can use ValidatingAdmissionPolicy. A check that must call a registry or a signature verifier needs a webhook engine such as Kyverno.

## Try it on paper

The Trivy scan of `alpine:3.21` and the Pod image list ran on 1 January 2027. The placeholder `cosign verify` below is the docs shape. A keyless verify with no identity flags failed and required `--certificate-identity` or `--certificate-identity-regexp`. The key-pair sign, verify, and attest ran against a local registry, separate from this placeholder.

```shell
trivy image --severity HIGH,CRITICAL alpine:3.21
cosign verify registry.example.com/app@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa --certificate-identity=ci@example.com --certificate-oidc-issuer=https://accounts.example.com
kubectl get pods -A -o jsonpath='{range .items[*]}{.spec.containers[*].image}{"\n"}{end}'
```

The last command lists image names currently in Pod specs. Tags in that list are the first migration target.

## When it goes wrong

- **Trivy exits 0 on a stale database.** Update the vulnerability database, then rescan.
- **`cosign verify` fails with no matching signatures.** The digest is unsigned, or the identity flags do not match the signer.
- **Admission denies a sidecar you forgot.** Init containers and sidecars need the same signature rule as the main container.
- **A tag moved after you signed.** The signature is on the old digest. Pin the digest in the Pod spec.

## Recap

- Scan and sign the digest. Tags move.
- An SBOM lists packages so a later CVE can be matched to running images.
- cosign can sign with a key or with a keyless identity. Verify the identity.
- Admission is where the cluster enforces the signature. Audit first, then deny.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, Aqua Security, or Sigstore.*

```rail
id: "trivy-image"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "trivy image"
        text: "Scan a container image for vulnerabilities and other findings."
      - token: "--severity HIGH,CRITICAL"
        text: "Report only high and critical findings."
  - kind: "link"
    label: "Trivy documentation"
    href: "https://trivy.dev/latest/docs/"
```

```rail
id: "cosign-sign"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cosign sign"
        text: "Sign the image digest. Prefer the digest over a floating tag."
      - token: "cosign verify"
        text: "Check that a signature exists and matches the digest."
```
