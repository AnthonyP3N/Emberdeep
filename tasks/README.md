# tasks/

The Producer creates one file per role per job here, named `NN-<role>.md`, from `TEMPLATE.md`.
Agents change only the `status:` line and the `## Completion report` section of their own task.
On a QA FAIL the Producer sets the task back to `status: changes_requested` and appends a `## Round N changes` section.
