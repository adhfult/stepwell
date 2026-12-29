"""Convert the universities 0.2.0 US registry subset to an offline index."""
import csv
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

def read_schools(rows):
    result = set()
    for country, name, url in rows:
        if country != "US":
            continue
        parsed = urlsplit(url)
        # Use only published .edu hostnames. Drop userinfo, query strings
        # and fragments. Ignore addresses with embedded credentials.
        if (parsed.scheme not in ("http", "https") or parsed.username is not None
                or not re.fullmatch(r"[a-z0-9.-]+[.]edu", parsed.hostname or "")):
            continue
        target = "https://" + parsed.hostname + parsed.path
        result.add((name, target))
    return sorted(result, key=lambda row: (row[0].lower(), row[1]))

if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8-sig", newline="") as source:
        schools = read_schools(csv.reader(source))
    print(len(schools), "distinct school name and address pairs")
    with Path(__file__).with_name("us.json").open("w", encoding="utf-8") as dest:
        dest.write("[\n" + ",\n".join(json.dumps(row, ensure_ascii=False) for row in schools) + "\n]\n")
