---
title: "Kubernetes from Zero, part 86: Policy tooling"
description: "Compare Kyverno, OPA Gatekeeper, and Kubewarden by language, license, CNCF status, and how each tool reports policy results."
pubDate: "2027-02-05T22:00:00Z"
series: k8s-from-zero
series_order: 86
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - policy
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-86-policy-tooling-0a8e2f5d.jpg
heroAlt: "Three paper gatehouses stand over a navy torn path, each holding a cream card with a grid, a branching tree, or a honeycomb of circles."
author: desk-bot
lessonKit:
  id: k8s-86
wildness:
  rating: 2
  verified: "Engines installed on kind 1 Jan 2027; Kyverno CEL policy reported"
  claimed: "CNCF dates and release numbers from pages opened 1 Jan 2027"
verdict: "Pick one policy engine, write rules in its language, report first, then enforce."
sources:
  - title: "Kyverno introduction"
    url: https://kyverno.io/docs/introduction/
  - title: "Kyverno Policy Reports"
    url: https://kyverno.io/docs/policy-reports/
  - title: "Kyverno CNCF project page"
    url: https://www.cncf.io/projects/kyverno/
  - title: "Kyverno releases"
    url: https://github.com/kyverno/kyverno/releases/latest
  - title: "OPA Gatekeeper audit"
    url: https://open-policy-agent.github.io/gatekeeper/website/docs/audit/
  - title: "Gatekeeper releases"
    url: https://github.com/open-policy-agent/gatekeeper/releases/latest
  - title: "Open Policy Agent CNCF project page"
    url: https://www.cncf.io/projects/open-policy-agent-opa/
  - title: "Kubewarden documentation"
    url: https://docs.kubewarden.io/
  - title: "Kubewarden Admission Controller quick start"
    url: https://docs.kubewarden.io/admission-controller/latest/en/quick-start.html
  - title: "Kubewarden monitor mode"
    url: https://docs.kubewarden.io/admission-controller/latest/en/reference/monitor-mode.html
  - title: "Kubewarden audit scanner Policy Reports"
    url: https://docs.kubewarden.io/admission-controller/latest/en/explanations/audit-scanner/policy-reports.html
  - title: "Kubewarden safe-labels policy"
    url: https://artifacthub.io/packages/kubewarden/kubewarden-policy-library/safe-labels
  - title: "Kubewarden CNCF project page"
    url: https://www.cncf.io/projects/kubewarden/
  - title: "Kubewarden controller releases"
    url: https://github.com/kubewarden/kubewarden-controller/releases/latest
  - title: "Kyverno migrating to CEL policies"
    url: https://kyverno.io/docs/guides/migration-to-cel/
  - title: "Kubernetes from Zero, part 74: Policy engines"
    url: https://aitamer.news/posts/k8s-from-zero-74-policy-engines/
---

Part 74 wrote one replica rule as ValidatingAdmissionPolicy CEL, a Kyverno policy, and a Gatekeeper constraint. This lesson is a field guide to the three admission tools a cluster team is most likely to meet: Kyverno, OPA Gatekeeper, and Kubewarden. The question is which language each tool uses, how it reports findings, and what the public record said on 1 January 2027.

On 1 January 2027 this lab installed Kyverno **v1.20.0**, Gatekeeper **v3.24.0**, and Kubewarden Admission Controller **v1.40.0** on kind **v0.33.0** with node image **v1.37.0** and kubectl **v1.38.0**. The Kyverno ValidatingPolicy below was applied and wrote PolicyReport failures for Pods that lacked a `team` label. Confirm field names against the version you install.

Kubernetes docs cited in this series are for **v1.38.0**. kubectl stable was **v1.38.0**. kind **v0.33.0** still defaults to node image **v1.37.0**.

## What you will learn

1. Which policy language each of the three tools uses.
2. The CNCF maturity, license, and latest release checked on 1 January 2027.
3. How the same required-label rule looks in each tool.
4. Where each tool records a finding, and why report mode comes before deny.

![Kyverno writes YAML or CEL. Gatekeeper writes Rego. Kubewarden runs WebAssembly policies.](/diagrams/k8s-from-zero-86-policy-tooling/policy-languages.svg)

## Three tools, three languages

[Kyverno](https://kyverno.io/docs/introduction/) is a policy engine that started on Kubernetes. Policies are Kubernetes resources. Authors write YAML and CEL. Kyverno can validate, mutate, generate, or clean up resources, and it can verify image metadata. As of Kyverno v1.19, `ClusterPolicy` is deprecated. The [CEL migration guide](https://kyverno.io/docs/guides/migration-to-cel/) says those legacy types will be removed in v1.20. The v1.20.0 install on 1 January 2027 still registered the `ClusterPolicy` CRD and warned that `ClusterPolicy` is deprecated. New rules belong in `ValidatingPolicy` and the other `policies.kyverno.io` types.

[OPA Gatekeeper](https://open-policy-agent.github.io/gatekeeper/website/docs/audit/) is the Kubernetes admission project built on Open Policy Agent. The rule lives in Rego inside a `ConstraintTemplate`. A `Constraint` supplies the match and the parameters.

[Kubewarden](https://docs.kubewarden.io/) is a policy engine whose admission controller runs WebAssembly modules. The project page lists CEL, Rego, Rust, Go, YAML, and other languages as ways to author those modules. A `ClusterAdmissionPolicy` names the module, the policy server, and the match rules.

Use the language the reviewers can read. Two engines that both deny the same write produce two error messages and two outage modes.

## Public record on 1 January 2027

| Tool | Latest release checked | License | CNCF status |
|---|---|---|---|
| Kyverno | v1.20.0 (12 November 2026) | Apache-2.0 | Graduated, 16 March 2026 |
| OPA Gatekeeper | v3.24.0 (9 December 2026) | Apache-2.0 | OPA graduated, 29 January 2021 |
| Kubewarden controller | v1.40.0 (21 December 2026) | Apache-2.0 | Sandbox, accepted 17 June 2022 |

The [Kyverno CNCF page](https://www.cncf.io/projects/kyverno/) records graduation on 16 March 2026. The [OPA CNCF page](https://www.cncf.io/projects/open-policy-agent-opa/) records OPA graduation on 29 January 2021. Gatekeeper is the Kubernetes admission project in that family; its GitHub repository license is Apache-2.0. The [Kubewarden CNCF page](https://www.cncf.io/projects/kubewarden/) still lists Sandbox, accepted 17 June 2022. The Kubewarden docs home lists the Admission Controller as Stable, and lists SBOM Scanner and Runtime Enforcer as Beta.

These dates and versions are a snapshot. Check the release pages again before you pin a chart.

## Same rule, three encodings

The rule in English: a Pod must carry a `team` label.

![The same required-label rule written for Kyverno, Gatekeeper, and Kubewarden.](/diagrams/k8s-from-zero-86-policy-tooling/same-policy-three-tools.svg)

The [Kyverno Policy Reports](https://kyverno.io/docs/policy-reports/) page shows this rule as a CEL `ValidatingPolicy` in audit:

```yaml
apiVersion: policies.kyverno.io/v1
kind: ValidatingPolicy
metadata:
  name: require-team-label
spec:
  validationActions: [Audit]
  evaluation:
    background:
      enabled: true
  matchConstraints:
    resourceRules:
      - apiGroups: ['']
        apiVersions: ['v1']
        operations: ['CREATE', 'UPDATE']
        resources: ['pods']
  validations:
    - expression: has(object.metadata.labels) && has(object.metadata.labels.team)
      message: Pods must have a team label.
```

Gatekeeper splits the same idea into a template and a constraint. A stock required-labels constraint checks that named keys exist:

```yaml
apiVersion: constraints.gatekeeper.sh/v1beta1
kind: K8sRequiredLabels
metadata:
  name: pods-must-have-team
spec:
  enforcementAction: dryrun
  match:
    kinds:
      - apiGroups: [""]
        kinds: ["Pod"]
  parameters:
    labels:
      - key: team
```

`K8sRequiredLabels` is a constraint kind you install from a ConstraintTemplate. `dryrun` records violations and does not reject the write.

Kubewarden points a `ClusterAdmissionPolicy` at a policy module. The [quick start](https://docs.kubewarden.io/admission-controller/latest/en/quick-start.html) uses `policies.kubewarden.io/v1` and requires `spec.mutating`. The older `v1alpha2` API is still served and is marked deprecated. Start in monitor mode so a failed check is recorded and the write still succeeds:

```yaml
apiVersion: policies.kubewarden.io/v1
kind: ClusterAdmissionPolicy
metadata:
  name: require-team-label
spec:
  mode: monitor
  mutating: false
  module: registry://ghcr.io/kubewarden/policies/safe-labels:v1.0.16
  settings:
    mandatory_labels:
      - team
  rules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      resources: ["pods"]
      operations: ["CREATE", "UPDATE"]
```

The [safe-labels](https://artifacthub.io/packages/kubewarden/kubewarden-policy-library/safe-labels) policy rejects a resource that lacks a key listed in `mandatory_labels`. Pin a version tag. The [monitor mode](https://docs.kubewarden.io/admission-controller/latest/en/reference/monitor-mode.html) page says `mode` defaults to `protect` if you omit it. You can move a policy from `monitor` to `protect`. You cannot move it from `protect` back to `monitor` without deleting and recreating it.

On 1 January 2027, applying the old sample (`v1alpha2`, module `user-group-psp:v0.1.3`, no `mutating` field) failed with `spec.mutating: Required value`. The v1 object above was accepted.

## Reporting

![Audit records a finding and still admits the object. Deny or protect rejects the write.](/diagrams/k8s-from-zero-86-policy-tooling/reporting.svg)

[Kyverno Policy Reports](https://kyverno.io/docs/policy-reports/) are Kubernetes resources. A `PolicyReport` covers a namespaced object. A `ClusterPolicyReport` covers a cluster-scoped object. Reports describe resources that exist. Background scans can evaluate objects that were created before the policy. Results include `pass`, `fail`, `warn`, `error`, and `skip`.

Gatekeeper [audit](https://open-policy-agent.github.io/gatekeeper/website/docs/audit/) walks existing objects on an interval. Violations appear in the constraint `status`, in audit logs, and in Prometheus metrics such as `gatekeeper_violations`. Constraint status keeps a capped list of violations. The default cap is 20.

Kubewarden records admission decisions in policy-server traces and metrics. Monitor mode accepts every request and still records what protect mode would have done. The audit scanner writes scan results as OpenReports `Report` and `ClusterReport` objects by default since Admission Controller 1.33. PolicyReport CRDs are deprecated and are not installed unless you opt in.

Day one: report. List every object that would fail. Fix the workloads, or write a narrow exception. Then switch the same rule to deny, Enforce, or protect.

## Try it

On a plain kind cluster the first commands fail because the resource types are missing. After the engines are installed, the same commands list the objects.

```shell
kubectl get validatingpolicy
kubectl get constraints
kubectl get clusteradmissionpolicy
kubectl get policyreport -A
kubectl get clusterpolicyreport
```

On 1 January 2027 a plain kind cluster printed `the server doesn't have a resource type` for each of those names. After Kyverno v1.20.0 was installed, `kubectl get validatingpolicy` listed `require-team-label`, and `kubectl get policyreport -A` listed failures for Pods without a `team` label. After Gatekeeper v3.24.0 and the required-labels ConstraintTemplate were installed, `kubectl get constraints` listed `pods-must-have-team` with `dryrun`.

## When it goes wrong

- **A policy exists and nothing is denied.** The action is still Audit, dryrun, or monitor.
- **Every matching write fails.** The webhook is down with `failurePolicy: Fail`, or the rule matches more objects than you intended.
- **Old Pods still lack the label.** Admission checks writes. Background scan or audit is what finds objects that already exist.
- **A Kubewarden policy is in protect and you want monitor.** Delete the policy and create it again with `mode: monitor`.

## Recap

- Kyverno uses YAML and CEL. Gatekeeper uses Rego. Kubewarden runs WebAssembly modules.
- On 1 January 2027, Kyverno was CNCF Graduated, OPA was Graduated, and Kubewarden was Sandbox.
- Encode one rule, report it, then enforce it.
- Keep one engine on the admission path for a given rule.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, Kyverno, the Open Policy Agent project, or Kubewarden.*

```rail
id: "list-policies"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl get validatingpolicy"
        text: "List Kyverno ValidatingPolicy objects, if that API is installed."
      - token: "kubectl get constraints"
        text: "List Gatekeeper constraints, if that API is installed."
      - token: "kubectl get clusteradmissionpolicy"
        text: "List Kubewarden cluster admission policies, if that API is installed."
      - token: "kubectl get policyreport -A"
        text: "List PolicyReport objects in every namespace."
      - token: "kubectl get clusterpolicyreport"
        text: "List ClusterPolicyReport objects for cluster-scoped resources."
```
