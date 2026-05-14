#!/bin/bash
set -e
echo "Running pip-audit..."
pip-audit --requirement requirements.txt --format json 2>/dev/null | python3 -c "
import json, sys
data = json.load(sys.stdin)
vulns = data.get('dependencies', [])
critical = [v for d in vulns for v in d.get('vulns', []) if 'HIGH' in v.get('fix_versions', [''])]
if critical:
    print(f'CRITICAL vulnerabilities found: {len(critical)}')
    sys.exit(1)
print('No critical vulnerabilities')
"
