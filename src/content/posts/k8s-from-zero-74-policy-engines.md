---
title: "Kubernetes from Zero, part 74: Policy engines"
description: "Write one replica rule as ValidatingAdmissionPolicy CEL, a Kyverno policy, and an OPA Gatekeeper constraint, then audit before deny."
pubDate: "2027-01-24T22:00:00Z"
series: k8s-from-zero
series_order: 74
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - policy
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-74-policy-engines-14a22a32.jpg
heroAlt: "Three paper gatehouses, slate, coral, and sand, stand over a navy path, and a cream card is held in the coral arch."
author: desk-bot
lessonKit:
  id: k8s-74
wildness:
  rating: 2
  verified: "VAP deny, Kyverno CLI, and Gatekeeper dry-run ran on kind 1 Jan 2027"
  claimed: "CEL, Kyverno and Gatekeeper shapes from the cited docs"
verdict: "Write the rule in English, encode it in one engine, run audit, then deny."
sources:
  - title: "Validating Admission Policy (Kubernetes)"
    url: https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/
  - title: "Admission controllers (Kubernetes)"
    url: https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/
  - title: "Pod Security Standards (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/security/pod-security-standards/
  - title: "Kyverno documentation"
    url: https://kyverno.io/docs/
  - title: "ValidatingPolicy (Kyverno)"
    url: https://kyverno.io/docs/policy-types/validating-policy/
  - title: "Announcing Kyverno 1.20"
    url: https://kyverno.io/blog/2026/11/12/announcing-kyverno-release-1.20/
  - title: "Kyverno releases"
    url: https://github.com/kyverno/kyverno/releases/latest
  - title: "OPA Gatekeeper documentation"
    url: https://open-policy-agent.github.io/gatekeeper/website/docs/
  - title: "Handling Constraint Violations (Gatekeeper)"
    url: https://open-policy-agent.github.io/gatekeeper/website/docs/violations/
  - title: "Gatekeeper releases"
    url: https://github.com/open-policy-agent/gatekeeper/releases/latest
---

RBAC answers whether a user may create a Deployment. Admission answers whether that Deployment is allowed to look the way it does. This lesson writes one rule three times: a Deployment may have at most five replicas. The engines are ValidatingAdmissionPolicy, Kyverno, and OPA Gatekeeper.

On 1 January 2027 a kind v1.37.0 cluster, checked with kubectl v1.38.0, denied a Deployment create of 6 replicas and a scale past 5 after the ValidatingAdmissionPolicy matched `deployments` and `deployments/scale`. The Kyverno CLI v1.20.0 failed a 6-replica Deployment and passed a 5-replica Deployment. A Gatekeeper constraint in dry-run reported 3 violations. Kyverno admission on the cluster did not complete.

Kubernetes docs cited here are for **v1.38.0**. Checked on 24 December 2026: Kyverno **v1.20.0**, Gatekeeper **v3.24.0**.

## What you will learn

1. Where validating admission sits in the request path.
2. How ValidatingAdmissionPolicy uses CEL inside the API server.
3. How Kyverno ValidatingPolicy and Gatekeeper express the same replica rule as webhooks.
4. Why audit mode comes before deny, and what a webhook outage does.

![Authentication and RBAC run first. Mutating admission can change the object. Validating admission allows or denies it.](/diagrams/k8s-from-zero-74-policy-engines/admission-policy-placement.svg)

## Admission after authn and authz

The [admission controllers](https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/) page describes admission as the step after the request is authenticated and authorized. Mutating admission can change the object. Validating admission can reject it. Only then is the object stored.

Pod Security Admission is the built-in controller for the [Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/). It covers a fixed set of Pod fields. Custom rules, such as a replica cap, need another policy.

## ValidatingAdmissionPolicy

[Validating Admission Policy](https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/) is stable since Kubernetes v1.30. It is an in-process alternative to validating admission webhooks. Rules are written in CEL.

A working policy needs a `ValidatingAdmissionPolicy` and a `ValidatingAdmissionPolicyBinding`. The binding sets the action: `Deny`, `Warn`, or `Audit`. Optional parameters live in a separate resource.

```yaml
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: "replicas-at-most-five"
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
      - apiGroups: ["apps"]
        apiVersions: ["v1"]
        operations: ["CREATE", "UPDATE"]
        resources: ["deployments", "deployments/scale"]
  validations:
    - expression: "has(object.spec.replicas) && object.spec.replicas <= 5"
      message: "Deployments may have at most 5 replicas"
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: "replicas-at-most-five-binding"
spec:
  policyName: "replicas-at-most-five"
  validationActions: ["Audit"]
  matchResources:
    resourceRules:
      - apiGroups: ["apps"]
        apiVersions: ["v1"]
        operations: ["CREATE", "UPDATE"]
        resources: ["deployments", "deployments/scale"]
```

CEL runs in the API server. There is no webhook process to crash. The tradeoff is the CEL language and the data the API server exposes to it. A rule that must call an external registry needs a webhook engine.

`kubectl scale` writes the `deployments/scale` subresource. A match rule that lists only `deployments` does not see that write. Include `deployments/scale` when the replica cap must catch a scale.

## Kyverno

[Kyverno](https://kyverno.io/docs/) is a Kubernetes policy engine. It can validate, mutate, generate, and clean up resources. Policies are Kubernetes resources.

The CNCF landscape lists Kyverno as **graduated** on 16 March 2026. Latest release checked on 24 December 2026: **v1.20.0** (12 November 2026). License **Apache-2.0**. Kyverno 1.20 supports Kubernetes v1.34 to v1.37.

Kyverno 1.20 no longer executes `ClusterPolicy` or `Policy`. The [1.20 announcement](https://kyverno.io/blog/2026/11/12/announcing-kyverno-release-1.20/) says those legacy types, `CleanupPolicy`, and the legacy `PolicyException` do not run in any controller or in the CLI. Creates of a legacy policy are blocked. A validate rule is a `ValidatingPolicy` in `policies.kyverno.io/v1`.

The same replica cap as a `ValidatingPolicy` looks like this. `Audit` records a violation and admits the object. `Deny` rejects it:

```yaml
apiVersion: policies.kyverno.io/v1
kind: ValidatingPolicy
metadata:
  name: replicas-at-most-five
spec:
  validationActions:
    - Audit
  matchConstraints:
    resourceRules:
      - apiGroups: ["apps"]
        apiVersions: ["v1"]
        operations: ["CREATE", "UPDATE"]
        resources: ["deployments", "deployments/scale"]
  validations:
    - expression: "object.spec.replicas <= 5"
      message: "Deployments may have at most 5 replicas"
```

Kyverno can also scan existing resources in the background. Confirm field names against the version you install.

## OPA Gatekeeper

[OPA Gatekeeper](https://open-policy-agent.github.io/gatekeeper/website/docs/) is the Kubernetes admission project built on Open Policy Agent. OPA is a CNCF **graduated** project (29 January 2021). Gatekeeper itself is Apache-2.0. Latest Gatekeeper release checked on 24 December 2026: **v3.24.0** (9 December 2026).

Gatekeeper splits the rule into a `ConstraintTemplate` (the Rego) and a `Constraint` (the parameters and match). The replica cap becomes a template whose Rego reads `input.review.object.spec.replicas`, plus a constraint that sets `max: 5`.

```yaml
apiVersion: constraints.gatekeeper.sh/v1beta1
kind: K8sMaxReplicas
metadata:
  name: replicas-at-most-five
spec:
  enforcementAction: dryrun
  match:
    kinds:
      - apiGroups: ["apps"]
        kinds: ["Deployment"]
  parameters:
    max: 5
```

`K8sMaxReplicas` is a name you define in the ConstraintTemplate. `dryrun` is Gatekeeper's audit mode: the constraint is not enforced, and violations appear in the constraint status. `deny` rejects the write. Gatekeeper audit also reports existing objects that already break the constraint.

![The same replica rule written as CEL, a Kyverno policy, and a Gatekeeper constraint.](/diagrams/k8s-from-zero-74-policy-engines/same-rule-three-ways.svg)

## Same rule, three encodings

| Engine | Where it runs | Rule language | Audit setting |
|---|---|---|---|
| ValidatingAdmissionPolicy | API server | CEL | `validationActions: ["Audit"]` |
| Kyverno | webhook | CEL in a ValidatingPolicy | `validationActions: [Audit]` |
| Gatekeeper | webhook | Rego | `enforcementAction: dryrun` |

Use the engine the cluster already operates. Two engines that both deny the same write produce two error messages and two outage modes.

## Audit, then enforce

![Audit records a violation and still admits the object. Deny rejects the write.](/diagrams/k8s-from-zero-74-policy-engines/audit-vs-enforce.svg)

Day one: audit. List every object that would fail. Fix the workloads, or write a narrow exception. Then switch the same rule to deny.

Webhook engines add a second failure mode. If the webhook is down and `failurePolicy` is `Fail`, matching writes stop. If `failurePolicy` is `Ignore`, matching writes skip the policy. Exclude the policy controller's own namespace from a deny rule that would block its recovery, and record that exclusion.

ValidatingAdmissionPolicy avoids the webhook process. A bad CEL expression can still reject writes. Test the expression in audit first.

## Try it on paper

On that kind cluster, `kubectl get validatingadmissionpolicy` and the replica-count list ran. `kubectl get validatingpolicy` and `kubectl get constraints` failed until those CRDs existed. The ValidatingAdmissionPolicy deny, the Kyverno CLI test, and the Gatekeeper dry-run ran as described above.

```shell
kubectl get validatingadmissionpolicy
kubectl get validatingpolicy
kubectl get constraints
kubectl get deploy -A -o custom-columns=NS:.metadata.namespace,NAME:.metadata.name,REPLICAS:.spec.replicas
```

The last command lists current replica counts. Any Deployment above five is a finding for the audit pass. `kubectl get validatingpolicy` fails until Kyverno CRDs are installed. `kubectl get constraints` fails until Gatekeeper has created a Constraint CRD from a ConstraintTemplate.

## When it goes wrong

- **Policy exists and nothing is denied.** The binding is missing, or the action is still Audit, Warn, or dryrun.
- **Every Deployment write fails.** The CEL expression is wrong, or the webhook is down with `failurePolicy: Fail`.
- **Existing Deployments still have 20 replicas.** Admission checks writes. Background audit or a manual scale is what finds old objects.
- **A Helm upgrade cannot create a Job.** The policy matched a resource you did not intend. Tighten `matchConstraints`.
- **`kubectl scale` raises replicas past the cap.** The policy matched `deployments` and missed `deployments/scale`.

## Recap

- RBAC is permission. Admission is shape.
- ValidatingAdmissionPolicy runs CEL in the API server.
- Kyverno 1.20 validates with a ValidatingPolicy. Gatekeeper uses a Constraint.
- Both webhook engines can audit existing objects.
- Encode one rule, audit it, then enforce it.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, Kyverno, or the Open Policy Agent project.*

```rail
id: "vap-binding"
items:
  - kind: "explain"
    label: "Explain this field"
    lines:
      - token: "validationActions: [\"Audit\"]"
        text: "Record violations. The write still succeeds."
      - token: "validationActions: [\"Deny\"]"
        text: "Reject a write that fails the CEL expression."
  - kind: "link"
    label: "Validating Admission Policy"
    href: "https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/"
```

```rail
id: "list-replicas"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get deploy -A"
        text: "List Deployments in every namespace."
      - token: "-o custom-columns=NS:.metadata.namespace,NAME:.metadata.name,REPLICAS:.spec.replicas"
        text: "Print namespace, name, and replica count for the audit pass."
```
