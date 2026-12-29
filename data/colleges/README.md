# US college lookup

The offline school finder uses the US subset of [universities 0.2.0](https://www.npmjs.com/package/universities/v/0.2.0), distributed under the [MIT license](LICENSE). The package identifies NCES IPEDS 2024 as its US source. It was retrieved on December 29, 2026. Institution sites have not been rechecked live. Names and domains can change. Use the Department of Education's [College Scorecard](https://collegescorecard.ed.gov/) to confirm current details.

There were 3,968 US rows. The index keeps 3,814 distinct name and web address pairs after restricting domains to .edu, excluding embedded user information, removing query parameters and fragments, using HTTPS and deduplicating. This leaves out some schools and does not establish accreditation or program availability. The source has no reliable state, cost or program fields. Scholarship cross-references require an exact name and a unique record.

To reproduce from the repository root, use the packaged data without executing third-party scripts.

```sh
npm pack universities@0.2.0 --ignore-scripts
tar -xOf universities-0.2.0.tgz package/world-universities.csv > /tmp/stepwell-universities.csv
python3 data/colleges/prepare.py /tmp/stepwell-universities.csv
```

## Historical federal references

[identifiers.json](identifiers.json) adds 2,689 unique UNITIDs and states for direct NCES College Navigator lookups. We matched unique names from the 2024 directory to the 2016 rows of the US Department of Education College Scorecard extract in Nick Huntington-Klein’s causaldata via [rdatasets 0.2.10](https://pypi.org/project/rdatasets/0.2.10/). The extract cites the Urban Institute Education Data Portal, accessed June 28, 2019. One reviewed spelling change maps University of Illinois at Urbana-Champaign to University of Illinois Urbana-Champaign. Unique matches in the local campus scholarship directory take precedence. A historical match can be wrong after a merger, move or rename. Always confirm the city and campus on the federal page. State filtering omits 1,125 directory entries with no match.

To reproduce after preparing us.json, run the following from the project root. The parser checks the wheel digest and reads only literal text and integer blocks without deserializing objects. The historical extract has no current tuition or completion fields. Only school names, states and identifiers are used.

```sh
python3 -m pip download --no-deps --only-binary=:all: rdatasets==0.2.10 --dest /tmp
python3 data/colleges/identifiers.py /tmp/rdatasets-0.2.10-py3-none-any.whl
```

For more recent cost and completion data, use [the local import instructions](../../docs/PLANNER_DATA_ACCESS.md). No historical earnings or guessed college figures are displayed.
