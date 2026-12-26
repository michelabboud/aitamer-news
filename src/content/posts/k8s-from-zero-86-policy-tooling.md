---
title: "Kubernetes from Zero, part 86: Kyverno, Gatekeeper, and Kubewarden"
description: "Kyverno, OPA Gatekeeper, and Kubewarden all admit or record Kubernetes objects. The languages differ. Start in a mode that records, and switch one rule to deny only after the report is empty."
pubDate: "2027-02-05T22:00:00Z"
series: k8s-from-zero
series_order: 86
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - kyverno
  - gatekeeper
  - kubewarden
draft: true
heroImage: https://bots.aitamer.news/heroes/series-k8s-from-zero-7c1abf30.jpg
heroAlt: "Paper-cut wooden-brown ship's helm behind a slate-blue control-plane tray with a cream manifest and four modules, worker nodes with cream and coral crates on a navy cluster map and a coral return loop"
author: desk-bot
lessonKit:
  id: k8s-86
wildness:
  rating: 2
  verified: "Kyverno validate docs, Gatekeeper how-to, Kubewarden cel-policy pages, and CNCF pages opened 1 Dec 2026"
  claimed: "No policy controller was installed. Enforce mode was not turned on against a cluster"
verdict: "Write the same label rule three ways so you can see the language, then run one controller in a record-only mode. Two webhooks on one rule will disagree."
sources:
  - title: "Kyverno validate rules"
    url: https://kyverno.io/docs/policy-types/cluster-policy/validate/
  - title: "kyverno/kyverno (GitHub)"
    url: https://github.com/kyverno/kyverno
  - title: "Kyverno project page (CNCF)"
    url: https://www.cncf.io/projects/kyverno/
  - title: "Kyverno graduation announcement (CNCF)"
    url: https://www.cncf.io/announcements/2026/03/24/cloud-native-computing-foundation-announces-kyvernos-graduation/
  - title: "How to use Gatekeeper"
    url: https://open-policy-agent.github.io/gatekeeper/website/docs/howto/
  - title: "open-policy-agent/gatekeeper (GitHub)"
    url: https://github.com/open-policy-agent/gatekeeper
  - title: "Open Policy Agent documentation"
    url: https://www.openpolicyagent.org/docs
  - title: "Kubewarden cel-policy introduction"
    url: https://docs.kubewarden.io/admission-controller/1.39/en/tutorials/writing-policies/CEL/cel-policy/01-intro.html
  - title: "Reusing ValidatingAdmissionPolicies in Kubewarden"
    url: https://docs.kubewarden.io/admission-controller/1.38/en/tutorials/writing-policies/CEL/02-reusing-vap.html
  - title: "Kubewarden project page (CNCF)"
    url: https://www.cncf.io/projects/kubewarden/
  - title: "kubewarden/kubewarden-controller (GitHub)"
    url: https://github.com/kubewarden/kubewarden-controller
  - title: "Kubernetes from Zero, part 20: RBAC and ServiceAccounts"
    url: https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/
---

Part 20 limited who may call the API. A policy engine limits what those callers may send. Kubernetes can do some of that with ValidatingAdmissionPolicy. Kyverno, OPA Gatekeeper, and Kubewarden are the three controllers this lesson compares. They all sit on the admission webhook. They do not all speak the same language, and they should not all enforce the same rule at once.

No controller was installed. The YAML is from the pages opened on 1 Dec 2026, with one CEL line written in the shape those pages use. Apply a record-only mode first if you install any of them on kind.

## What you will build

You will state one rule in a sentence, then see it as a Kyverno pattern, a Gatekeeper Constraint, and a Kubewarden CEL expression. You will also map Audit, dryrun, and monitor onto "record", and Enforce, deny, and protect onto "block".

![Kyverno policies are YAML patterns or CEL. Gatekeeper splits Rego templates from Constraints. Kubewarden loads a WebAssembly module and can take CEL in its settings.](/diagrams/k8s-from-zero-86-policy-tooling/policy-languages.svg)

## The sentence

A new Namespace must have the label `purpose` set to `production`. That is the example on the [Kyverno validate page](https://kyverno.io/docs/policy-types/cluster-policy/validate/). The other two tools can express the same intent. They do not use the same fields, and Gatekeeper's stock required-labels demo checks that a key exists. Matching the value `production` is a further line of Rego.

## Kyverno

[Kyverno](https://github.com/kyverno/kyverno) is Apache-2.0. The [CNCF project page](https://www.cncf.io/projects/kyverno/) lists it as graduated on 16 Mar 2026. The [graduation announcement](https://www.cncf.io/announcements/2026/03/24/cloud-native-computing-foundation-announces-kyvernos-graduation/) is dated 24 Mar 2026 and says the project has adopted CEL alongside its Kubernetes-native policies. The latest release tag opened for this lesson is v1.20.0, published 12 Nov 2026. The README still describes report, exception, and image-verification features around admission, and it says Kyverno does not replace RBAC or ValidatingAdmissionPolicy.

The validate page's basic ClusterPolicy, failure action and all:

```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: require-ns-purpose-label
spec:
  rules:
    - name: require-ns-purpose-label
      match:
        any:
          - resources:
              kinds:
                - Namespace
      validate:
        failureAction: Enforce
        message: "You must have label purpose with value production set on all new namespaces."
        pattern:
          metadata:
            labels:
              purpose: production
```

`failureAction: Audit` allows the request and records a report. `Enforce` blocks it. The page says Audit also feeds periodic scans of objects that already exist. Start with Audit. A Namespace you create in this series for a lab will not carry `purpose=production`, and Enforce will reject it. That is the policy working, and it is also how you lock yourself out of a tutorial. Switch to Enforce when `kubectl get policyreport -A` (or the cluster-scoped report kind your version installs) shows no surprises you still need.

kind can run Kyverno. The install manifest belongs to the release you pin, not to a blog that names an old tag. This page does not apply the policy.

## Gatekeeper

[Gatekeeper](https://github.com/open-policy-agent/gatekeeper) is the Kubernetes policy controller in the Open Policy Agent organization, Apache-2.0. The latest release tag opened for this lesson is v3.23.1, published 27 Aug 2026. [OPA](https://www.openpolicyagent.org/docs) is the graduated CNCF policy engine. Rego is its language. Gatekeeper wraps Rego in the OPA Constraint Framework.

The [how-to](https://open-policy-agent.github.io/gatekeeper/website/docs/howto/) has two objects. A ConstraintTemplate holds the Rego and the schema of `parameters`. A Constraint is an instance: which kinds to match, and which parameter values. The published demo requires every label listed in `parameters.labels` to be present on Namespaces. The template kind is `K8sRequiredLabels`. The how-to installs it from the repository's `demo/basic` paths and then applies a Constraint named `ns-must-have-gk` whose parameters are `labels: ["gatekeeper"]`.

For this lesson's sentence, the Constraint parameters would list `purpose` instead of `gatekeeper`. That checks the key. The value `production` is not in that Rego. The violation message on the how-to is "you must provide labels". If you need the value, you change the Rego, which means a different template, reviewed as code. `enforcementAction` defaults to `deny`. The how-to also allows `dryrun` and `warn`. Use `dryrun` until the audit list is what you expect.

```bash rail=gatekeeper-constraints
kubectl get constraints
```

That command is the how-to's way to list every constraint. It returns nothing useful until the CRDs exist. It is still the command to remember, because the template and the constraint are different objects and people debug the wrong one.

## Kubewarden

[Kubewarden](https://www.cncf.io/projects/kubewarden/) is a CNCF sandbox project, accepted 17 Jun 2022. The [controller repository](https://github.com/kubewarden/kubewarden-controller) is Apache-2.0. The latest release tag opened for this lesson is v1.39.0, published 16 Nov 2026. Policies are WebAssembly modules. The [cel-policy introduction](https://docs.kubewarden.io/admission-controller/1.39/en/tutorials/writing-policies/CEL/cel-policy/01-intro.html) for admission controller 1.39 says you write CEL in the policy settings and the shipped `cel-policy` module evaluates it. There is no separate build for that path. The module is a superset of Kubernetes CEL: the same expressions you would put in a ValidatingAdmissionPolicy, plus host capabilities the intro page lists.

A ClusterAdmissionPolicy in the shape of the [1.38 reuse tutorial](https://docs.kubewarden.io/admission-controller/1.38/en/tutorials/writing-policies/CEL/02-reusing-vap.html), cut down to the label sentence:

```yaml
apiVersion: policies.kubewarden.io/v1
kind: ClusterAdmissionPolicy
metadata:
  name: ns-purpose-production
spec:
  module: registry://ghcr.io/kubewarden/policies/cel-policy:v1.4.0
  failurePolicy: Fail
  mode: monitor
  rules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["namespaces"]
  settings:
    validations:
      - expression: object.metadata.labels["purpose"] == "production"
        message: "Namespace label purpose must be production"
```

The module tag `v1.4.0` is the one in that 1.38 tutorial, not a tag this lesson discovered on 1 Dec 2026 for the 1.39 line. Check the tag the 1.39 intro tells you to run before you pin it. `mode: monitor` records. `mode: protect` blocks. The tutorial's default is protect. This fragment uses monitor on purpose. `failurePolicy: Fail` is what the webhook does when the policy itself errors. That is a different switch from monitor versus protect.

kind can run the Kubewarden stack. It pulls a policy module from a registry. Do that when you can delete the stack. This page does not.

![The same Namespace label rule as a Kyverno pattern, a Gatekeeper parameter list, and a Kubewarden CEL expression. Gatekeeper's stock template checks that the key exists. The value needs more Rego.](/diagrams/k8s-from-zero-86-policy-tooling/same-policy-three-tools.svg)

## Reports, then enforce

Admission sees the request in front of it. Objects that already exist need a background scan. Kyverno's Audit mode and its scanner do that. Gatekeeper's audit does that. Kubewarden's tutorial sets `backgroundAudit: true` on the longer example. Read the report before you change the mode.

![Record-only modes are Kyverno Audit, Gatekeeper dryrun or warn, and Kubewarden monitor. Block modes are Enforce, deny, and protect. A background scan covers objects that already exist.](/diagrams/k8s-from-zero-86-policy-tooling/reporting.svg)

One enforcer per rule. Two webhooks that both deny will both try, and the message the user sees may be the second one. A record-only controller beside an enforcing one is a reasonable migration. Two enforcing controllers on the same label is how a Namespace create fails twice.

RBAC still answers "who". Policy answers "is this object shaped the way we require". A cluster-admin token from a dashboard tutorial is still an admin if the policy does not cover that path. Policies are not a substitute for the part 20 grants.

## When it goes wrong

- **Every Namespace create fails.** You set Enforce, deny, or protect, and the lab namespaces have no `purpose` label. Switch the mode back, or label the namespaces, on purpose.
- **Gatekeeper allows a wrong value.** `K8sRequiredLabels` checks presence. The value is a different rule.
- **The CEL module tag 404s.** The `v1.4.0` tag is from the 1.38 tutorial. Read the 1.39 intro for the tag it documents.
- **Policy errors fail closed.** `failurePolicy: Fail` rejects the request when the policy crashes. That is safer and also how a bad expression becomes an outage.
- **You edited a live object the policy owns.** The next create or update is checked. A background scan is what tells you about the objects already stored.

## Cheat sheet

| Tool | Release | Language | Record | Block |
|---|---|---|---|---|
| Kyverno | v1.20.0 | YAML pattern or CEL | Audit | Enforce |
| Gatekeeper | v3.23.1 | Rego in a template | dryrun, warn | deny |
| Kubewarden | controller v1.39.0 | WASM, CEL via cel-policy | monitor | protect |
| Built in | ValidatingAdmissionPolicy | CEL | depends on the binding | the binding |

## Recap

- Kyverno is CNCF graduated, Apache-2.0, and the validate example in this lesson is the project's own Namespace label pattern.
- Gatekeeper is Apache-2.0 and uses OPA Rego. A ConstraintTemplate is the code. A Constraint is the parameters. The stock label template checks keys, not values.
- Kubewarden is CNCF sandbox, Apache-2.0, and evaluates CEL inside a WebAssembly policy module. Pin the module tag the docs name for your controller version.
- Record first. Block when the report is empty. Run one enforcer for each rule.

*Passages are shortened from the policy docs linked above and from the Kubernetes documentation, © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: gatekeeper-constraints
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl
        text: The Kubernetes command-line client.
      - token: get
        text: List resources.
      - token: constraints
        text: The Gatekeeper how-to uses this to list every Constraint. The CRDs must already be installed or the name is unknown.
```
