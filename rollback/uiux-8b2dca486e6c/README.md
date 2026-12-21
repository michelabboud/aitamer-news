# Restore the previous news template

Original commit `8b2dca486e6ca145b7a8fc2eaa6216e968860a54`. The files under `files/` mirror their repository
paths. The manifest lists every affected path and both Git blob IDs. A null
before value means the update introduced that file.

From a clean branch off current main, use Python 3.10+ to check for drift.

```sh
git switch -c restore/uiux-8b2dca486e6c
python3 rollback/uiux-8b2dca486e6c/restore.py
python3 rollback/uiux-8b2dca486e6c/restore.py --apply
git diff --cached --stat
```

Apply restores the original files and removes only files introduced by this
update that still match their recorded version. Review the staged diff, run
the news checks, commit and open a rollback PR. Stop on drift and reconcile
newer edits manually. Keep later articles, unrelated changes and this folder.
No command here publishes or resets the branch.
