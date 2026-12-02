# Assessment rules implemented

Raw marks and converted contributions are stored and shown separately. Calculations keep full precision. Rounding is applied once, to the final subject marks, using the configured number of decimals (default 2, half up).

## Configurable schemes (Admin > Customise > Assessment schemes)

Theory and practical marking schemes are data, not code, so the platform can be used by any university, school or board. An administrator edits them in the app; nothing needs changing in the source.

A scheme is a list of **groups**. Each group has:

| Field | Meaning |
|---|---|
| code, name | for example `CA`, "Continuous Assessment" |
| category | `internal` (adds to the internal total) or `external` (end-semester or board exam; adds only to the final total) |
| weight | the group's share of the 100 final marks |
| rule | `average` of all components, `best_n` (average of the best N, for example best 2 of 3), or `sum` (total of all components) |
| components | code, name and maximum marks of each assessed item |

Group marks = (average or total of component marks / maximum) x weight. Weights must add up to 100 because grading bands are defined on a 100 mark scale. Components that are averaged together must have the same maximum. Codes are 1 to 12 capital letters, digits or underscores and must be unique. Ties in "best N" count the earlier component. All components must be entered before a result can be approved; faculty enter 0 for an assessment a student missed.

Creating a version:
- Every change is saved as a new version (never edited in place) with a reason in the audit log. The newest version becomes current for new offerings.
- "Edit as new version" and the built-in templates (MAKAUT theory 2026, MAKAUT practical, a school example) fill the editor.
- **Apply to draft offerings** (optional) updates every draft offering of that type straight away: components are added, renamed or changed, saved marks of components that still exist are kept, and marks of components that were removed are deleted. A draft is skipped, and listed, if a saved mark is above a new maximum.
- Offerings that are submitted, approved, published or locked keep the version they were created with. A different scheme can be chosen for a single offering when it is created.
- Faculty marks tables, CSV import and export, reports and student marksheets are all built from the scheme, so they follow it automatically. For any group with more than one component the marks table shows the live result (for example the two counted CAs and the converted marks) and strikes through marks that do not count.

Sessional subjects are not part of a scheme; teachers define sessional components per subject.

Default schemes shipped with the system (migration 005 stores them in this format):

## Theory (100 marks): MAKAUT notification MAKAUT/RE-106/626, 29.10.2026

Internal assessment for each theory subject carries 30 marks.

| Component | Code | Raw maximum | Contribution |
|---|---|---:|---:|
| Continuous Assessment (three CAs, best two counted) | CA1, CA2, CA3 | 25 each | 15 |
| Assignment / Quiz | AQ | 10 | 10 |
| Attendance Regularity and Participation | ATT | 5 | 5 |
| Theory end-semester | ESE | 70 | 70 |

```
CA  = (average of the best two of CA1, CA2, CA3) / 25 x 15
AQ  = AQ  / 10 x 10        (entered out of 10)
ATT = ATT / 5  x 5         (entered out of 5)
Internal total = CA + AQ + ATT                 (maximum 30)
Final theory   = Internal total + End-sem      (maximum 100)
```

The notification also says that internal marks already entered on the portal in the current session are not final, and that the final consolidated marks out of 30 must be uploaded afresh before the form fill-up process. The CSV export of the marks table and the internal marksheet give the faculty the figures to upload.

The old CA1/CA2, ECA and WCA rules are not in the code. Migration 004 moved every theory offering to the 2026 scheme and removed ECA and WCA marks; migration 005 stored the schemes in the configurable format. The retired theory v1 row is kept as an archived, read-only record because published results point at it.

## Practical (100 marks)

Unchanged by the 29.10.2026 notification, which leaves practical internal marks to the scheme prescribed for the subject and the PCA records.

```
PCA = (PCA1 + PCA2) / 2          PCA1, PCA2 out of 40
Final practical = PCA + Practical end-sem (out of 60)      (maximum 100)
Internal total = PCA                                        (maximum 40)
```

## Sessional (100 marks)

Teachers define components per subject (assignment, presentation, attendance, project, lab, viva, other). Each has a raw maximum and a weight. Weights must add up to 100 before results can be finalized.
```
contribution = (score / raw maximum) x weight
Final sessional = sum of contributions                     (maximum 100)
```

## Validation

Negative marks, marks above the maximum, non-numbers and duplicate entries are rejected, and nothing from that request is saved. Missing marks block submission and approval, so no misleading final result is produced.

## Grades, SGPA, CGPA

```
Credit points = credit x grade point
SGPA = sum(credit x grade point) / sum(credit)          eligible subjects of one semester
CGPA = sum(credit x grade point) / sum(credit)          over all eligible semesters, not an average of SGPAs
```
Repeated subjects count once, using the latest attempt. Subjects with no credits are excluded and flagged. Zero total credits gives "not available" rather than a number. A semester with any unpublished subject is shown as Incomplete with no SGPA or CGPA.

## Versions and locking

Every approved result stores the assessment scheme version and grading scheme used. Status flow: draft, submitted, approved, published, locked. Marks can change only in draft. Correcting a published or locked result needs an administrator reason, creates a new result version, and keeps the previously published version visible to students until the new one is published. All changes are in the audit log with actor, time, old value, new value and reason.
