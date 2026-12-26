---
title: "Kubernetes from Zero, part 74: one rule in ValidatingAdmissionPolicy, Kyverno, and Gatekeeper"
description: "CEL admission policies in the API server, Kyverno, and OPA Gatekeeper, on the same image-tag rule, in audit and in enforce."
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
  - admission
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-74-policy-engines-14a22a32.jpg
heroAlt: "Three paper gatehouses, slate, coral, and sand, stand over a navy path, and a cream card is held in the coral arch."
author: desk-bot
lessonKit:
  id: k8s-74
wildness:
  rating: 1
  verified: "Docs checked 1 Dec 2026 against the cited pages. No live cluster run."
  claimed: "CEL actions, Kyverno failureAction, and Gatekeeper's roles come from those pages."
verdict: "ValidatingAdmissionPolicy is CEL inside the API server. Kyverno and Gatekeeper are webhooks with their own languages. Audit records a miss. Enforce refuses the object."
sources:
  - title: "Validating admission policy (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/
  - title: "Explore validating and mutating admission policies (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tutorials/cluster-management/admission-policies/
  - title: "Kyverno introduction"
    url: https://kyverno.io/docs/introduction/
  - title: "Kyverno validate rules"
    url: https://kyverno.io/docs/policy-types/cluster-policy/validate/
  - title: "Kyverno project page (CNCF)"
    url: https://www.cncf.io/projects/kyverno/
  - title: "Gatekeeper introduction"
    url: https://open-policy-agent.github.io/gatekeeper/website/docs/
  - title: "kyverno on GitHub"
    url: https://github.com/kyverno/kyverno
  - title: "gatekeeper on GitHub"
    url: https://github.com/open-policy-agent/gatekeeper
  - title: "Kubernetes from Zero, part 73: scan an image, write an SBOM, and verify a signature"
    url: https://aitamer.news/posts/k8s-from-zero-73-supply-chain-security/
  - title: "Kubernetes documentation"
    url: https://kubernetes.io/docs/
  - title: "Creative Commons Attribution 4.0"
    url: https://creativecommons.org/licenses/by/4.0/
---

[Part 73](https://aitamer.news/posts/k8s-from-zero-73-supply-chain-security/) stopped at admission: CEL can look at an image string, and a signature check needs a webhook. This lesson puts the same string rule in three engines so you can see what each one costs to run. The rule is small on purpose. A container image must not use the tag `latest`.

The three engines are ValidatingAdmissionPolicy, Kyverno, and OPA Gatekeeper. One of them is built into Kubernetes v1.37. The other two are controllers you install.

## What you will build

A `ValidatingAdmissionPolicy` and a binding with `validationActions: [Deny]`. The same idea as a Kyverno `ClusterPolicy` with `failureAction: Enforce`. The same idea as a Gatekeeper `ConstraintTemplate` plus a `Constraint`. A second binding or action that records the miss instead of rejecting it. On kind, the CEL policy is the one that needs no extra install, because it has been stable since Kubernetes v1.30. Kyverno and Gatekeeper need their webhooks running. If those Pods are not up, a `failurePolicy` of `Fail` rejects the request for a different reason than a bad image tag.

![A request passes authentication, RBAC, and mutating admission. Validating admission then runs CEL in-process, or a Kyverno webhook, or a Gatekeeper webhook.](/diagrams/k8s-from-zero-74-policy-engines/admission-policy-placement.svg)

## Where a policy runs

A request is authenticated, then authorized, then admitted. Mutating admission can change the object. Validating admission accepts or rejects it. [ValidatingAdmissionPolicy](https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/) is stable since Kubernetes v1.30. The API server evaluates the CEL. There is no extra process to keep alive.

Kyverno and Gatekeeper register validating webhooks. Their controllers must be scheduled and Ready. The [Gatekeeper introduction](https://open-policy-agent.github.io/gatekeeper/website/docs/) describes Gatekeeper as that webhook, executing policies with Open Policy Agent, which it calls a CNCF graduated project. Kyverno's [introduction](https://kyverno.io/docs/introduction/) describes policies as YAML, including CEL, that can validate, mutate, generate, or clean up. The [CNCF project page](https://www.cncf.io/projects/kyverno/) records Kyverno as moved to Graduated on 16 March 2026. Both projects are Apache-2.0.

`failurePolicy` on a ValidatingAdmissionPolicy is `Fail` or `Ignore`. The reference says `Fail` is the default. It applies when the policy is misconfigured or the CEL errors, and only then is that failure enforced through the binding's actions. A CEL expression that returns false is enforced by `validationActions` regardless. `Ignore` skips the policy on those errors. That knob is not the same as audit mode.

## The same rule, three times

The CEL expression rejects a Pod whose containers include an image ending in `:latest`. It does not look at `initContainers` or `ephemeralContainers` until you add them. An image with no tag, such as `nginx`, does not end with `:latest`, so this expression allows it. Add a second expression when you want a tag or a digest on every image.

ValidatingAdmissionPolicy and its binding:

```yaml rail=vap-latest
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: disallow-latest-tag
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
      - apiGroups: [""]
        apiVersions: ["v1"]
        operations: ["CREATE", "UPDATE"]
        resources: ["pods"]
  validations:
    - expression: "object.spec.containers.all(c, !c.image.endsWith(':latest'))"
      message: "container images must not use the latest tag"
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: disallow-latest-tag
spec:
  policyName: disallow-latest-tag
  validationActions: [Deny]
```

A binding can limit itself with `matchResources`, including a namespace selector. Without that, this binding applies wherever the policy's `matchConstraints` match. The [admission policies tutorial](https://kubernetes.io/docs/tutorials/cluster-management/admission-policies/) lists the actions: `Deny` rejects the request, `Warn` returns a warning, `Audit` adds the failure to the audit event. You may not set `Deny` and `Warn` together. The API refuses that pair because it would report the failure twice.

Kyverno, using the field the validate page currently documents. `spec.validationFailureAction` is deprecated. Set `failureAction` on the validate rule.

```yaml rail=kyverno-latest
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: disallow-latest-tag
spec:
  rules:
    - name: require-image-tag-not-latest
      match:
        any:
          - resources:
              kinds:
                - Pod
      validate:
        failureAction: Enforce
        message: "container images must not use the latest tag"
        pattern:
          spec:
            containers:
              - image: "!*:latest"
```

The [validate page](https://kyverno.io/docs/policy-types/cluster-policy/validate/) says `Enforce` blocks the create or update, and `Audit` allows it and records a `PolicyReport` or `ClusterPolicyReport`. With `Audit`, set `emitWarning: true` if you also want the warning on the admission response. `failureActionOverrides` can Enforce in one namespace and Audit in another. For resources that already violate a new Enforce policy, Kyverno allows further updates that still violate, until an update makes them compliant, unless you set `validate.allowExistingViolations: false`.

Gatekeeper splits the rule in two. A `ConstraintTemplate` holds the Rego. A `Constraint` is the CRD that template defines, and it selects which objects to check. The introduction says validation can deny, warn, dry-run, audit, or report without changing the object, and that mutation is a different set of resources (`Assign`, `AssignMetadata`, `ModifySet`, `AssignImage`). Audit, in Gatekeeper, also means a controller that lists objects already in the cluster and reports violations. That is how you see misses that were created before the policy existed.

The template's Rego tests `input.review.object.spec.containers`. As with the CEL, init and ephemeral containers are a second check. `enforcementAction: deny` is the rejecting mode the introduction names. Use the reporting actions while you measure how many existing Pods would break.

![The latest-tag rule written as CEL, as a Kyverno validate rule, and as a Gatekeeper template plus constraint. All three miss an image that has no tag, and none of them checks a signature.](/diagrams/k8s-from-zero-74-policy-engines/same-rule-three-ways.svg)

## Parameters, so one policy serves many namespaces

The ValidatingAdmissionPolicy reference shows `paramKind` when the threshold should not be hard-coded in the CEL. The policy names the parameter resource. The binding's `paramRef` points at one object of that kind. The expression reads `params`. A policy that requires a parameter should test that `params` is set, because an unbound parameter leaves `params` null. The user who sends the request needs `get` on that parameter object. The reference says so: the authorization check is part of admission, and a parameter the caller cannot read is not a silent default.

You do not need parameters for the latest-tag rule. You do need them when the number changes by namespace, for example a maximum replica count. Put the number in a parameter object, bind it per namespace, and keep one expression. That is the split Gatekeeper already has between a ConstraintTemplate and a Constraint, and the split Kyverno has between a policy and a `PolicyException` or a per-namespace override. Learn the split on the built-in API first. It runs on kind with no webhook.

Match narrowly while you learn. A binding with a namespace selector labeled `policy.example.com/latest: deny` touches only namespaces you opted in. A cluster-wide deny on the first afternoon will reject charts you have not read. The tutorial's bindings use a namespace selector for this reason.

## Audit, warn, and enforce

| Engine | Record, object stored | Reject, object refused |
|---|---|---|
| ValidatingAdmissionPolicy | `validationActions: [Audit]` or `[Warn]` | `validationActions: [Deny]` |
| Kyverno | `failureAction: Audit` | `failureAction: Enforce` |
| Gatekeeper | dry-run, warn, or audit, as the introduction lists them | deny |

`failurePolicy: Fail` is the third column, and it is easy to mix up with Enforce. It answers "the policy machinery broke", not "the object broke the rule". A down webhook with Fail stops deploys. A down webhook with Ignore skips the policy and lets the object through. Pick that with the same care as the rule itself.

On kind, apply the ValidatingAdmissionPolicy first. Create a Pod with `image: nginx:latest` in a test namespace and confirm the API error names your message. Create one with a pinned tag and confirm it is accepted. Then install Kyverno or Gatekeeper in a cluster you can delete, in Audit or dry-run, and only then Enforce. Do not install both webhooks enforcing the same rule on a first day. Two denies are harder to read than one.

![Record mode stores the object and writes a report or a warning. Reject mode returns an API error and leaves etcd unchanged. failurePolicy is a separate switch for a broken policy.](/diagrams/k8s-from-zero-74-policy-engines/audit-vs-enforce.svg)

## When it goes wrong

- **Every create fails, including good images.** The webhook is unavailable and `failurePolicy` is Fail, or the expression errors. `kubectl get validatingwebhookconfigurations` shows the webhook. CEL type errors show up as policy failures, not as tag violations.
- **`nginx` is allowed and you wanted a tag.** The expression only rejects the suffix `:latest`. Add a check that the image contains `:` or `@`.
- **Deployments are allowed, Pods are not, and a bad image still runs.** This policy matches Pods. A Deployment creates Pods, so the Pod create is checked. If you also want the Deployment spec rejected before a rollout starts, add `apps/v1` deployments to a second rule. Match the object you want the author to see the error on.
- **Kyverno Enforce does not block an old Pod's next edit.** That is `allowExistingViolations`, documented as the default protection for objects that already existed. Set it false only when you mean to freeze those objects too.
- **Gatekeeper audit is empty and admission is not.** Audit lists current objects. A dry-run admission failure appears on the request. They are different views.

## Cheat sheet

| Task | Object | Field |
|---|---|---|
| In-process rule | `ValidatingAdmissionPolicy` | `validations[].expression` |
| Turn a CEL miss into a deny | `ValidatingAdmissionPolicyBinding` | `validationActions: [Deny]` |
| Warn, or audit, without deny | same binding | `Warn` or `Audit`, never both Deny and Warn |
| Broken-policy behaviour | the policy | `failurePolicy: Fail` or `Ignore` |
| Kyverno block | `validate.failureAction` | `Enforce` |
| Kyverno record | `validate.failureAction` | `Audit`, and a PolicyReport |
| Gatekeeper rule | `ConstraintTemplate` | Rego `violation` |
| Gatekeeper target | `Constraint` | match, and an enforcement action |

## Recap

- ValidatingAdmissionPolicy is stable CEL in kube-apiserver since v1.30. Kind at the series pin can run it with no extra controller.
- Kyverno and Gatekeeper are webhooks. Budget for them being down. `failurePolicy` decides that case.
- Write the rule three ways only while you are learning. Run one engine in production so the error text stays in one place.
- `Deny` and Kyverno `Enforce` and Gatekeeper deny refuse the object. Audit, warn, and dry-run store it and leave a record.
- A tag check is not a signature check. Part 73 is the other half.
- Include init and ephemeral containers, or say out loud that you did not.

*The CEL policy shape and the action names come from the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: vap-latest
items:
  - kind: explain
    label: Explain this policy
    lines:
      - token: "kind: ValidatingAdmissionPolicy"
        text: "CEL policy stored in the API. The API server evaluates it. Stable since Kubernetes v1.30."
      - token: "failurePolicy: Fail"
        text: "If the policy is misconfigured or the CEL errors, reject. Ignore would skip the policy instead."
      - token: "resources: [\"pods\"]"
        text: "Match Pod creates and updates. Deployments are a different resource."
      - token: "object.spec.containers.all(c, !c.image.endsWith(':latest'))"
        text: "True only when every container image does not end with the tag latest."
      - token: "kind: ValidatingAdmissionPolicyBinding"
        text: "Attaches the policy and chooses what a false expression does."
      - token: "validationActions: [Deny]"
        text: "Reject the request. Audit records it. Warn returns a warning. Deny and Warn together are not allowed."
  - kind: link
    label: Validating admission policy
    href: https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/
```

```rail
id: kyverno-latest
items:
  - kind: explain
    label: Explain this policy
    lines:
      - token: "kind: ClusterPolicy"
        text: "A cluster-wide Kyverno policy. A namespaced Policy is the other kind."
      - token: "kinds:"
        text: "Which resources the rule matches. Here, Pod."
      - token: "failureAction: Enforce"
        text: "Block non-compliant creates and updates. Audit would allow them and write a PolicyReport."
      - token: "image: \"!*:latest\""
        text: "Kyverno pattern: the image must not match the glob *:latest. The validate page documents patterns and CEL."
  - kind: link
    label: Kyverno validate rules
    href: https://kyverno.io/docs/policy-types/cluster-policy/validate/
```
