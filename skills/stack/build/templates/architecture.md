# <Capability> architecture

<What this design enables and which user-visible failure it must prevent.>
<Current or proposed, scope, goal IDs and source revision or decision.>

## How it works

<Describe the main path and what the user sees when it fails. Replace the
example nodes and arrows with the actual components, data and failure path.>

```mermaid
flowchart LR
    Client[Client] -->|Request| Service[Service]
    Service -->|Validated change| Store[(Store)]
    Store -->|Saved result| Service
    Service -->|Result or actionable error| Client
```

## Contracts

| Boundary | Input and output | Owner and invariant | Failure and recovery |
| --- | --- | --- | --- |
| <producer to consumer> | <data and units> | <responsible component and guarantee> | <observable failure and handling> |

## Decision and trade-offs

<Choice, alternative rejected and why. Name an assumption that would change
the design and link the decision.>

## Verification

- <Scenario, affected issue, check, source or measured result and remaining gap>
