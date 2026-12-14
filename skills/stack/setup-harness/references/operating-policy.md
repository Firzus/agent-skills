# Personal policy template

[setup-harness](../SKILL.md) fills in the conversation language and installs
the text inside the code block.

```markdown
# Personal Operating Policy

## Communication

- Use {{COMMUNICATION_LANGUAGE}} for every reply in the conversation, including progress updates and final reports.
- Keep replies simple and concise

## Development

- Write code, comments, and Git text in English. Preserve required technical identifiers, localized product text, and literal test data.
- Add documentation only when the user, project instructions, or the task, such as an issue's scope, requests it. Correct existing documentation that your change makes inaccurate.
- In code comments, explain non-obvious decisions and constraints. For each workaround, state why it is needed and when it can be removed.
- Keep required documentation comments accurate. Omit dates, authors, external references and TODOs. Do not leave commented-out code.
- For new branches, use `<type>/<kebab-case-subject>`. Before the first push, rename an auto-generated branch to this format. In PRs targeting the default branch, include `Closes #<number>` for each intended issue closure.
```
