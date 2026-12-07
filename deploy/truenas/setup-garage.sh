#!/bin/sh
# Run once in the TrueNAS shell after the app is running:
#   sh setup-garage.sh
# Creates the storage layout, the "photos" bucket and a key for the website, then prints the key.
set -e
C=$(docker ps --format '{{.Names}}' | grep -i garage | head -1)
[ -n "$C" ] || { echo "Garage isn't running. Start the app in TrueNAS first."; exit 1; }
G="docker exec $C /garage"

NODE=$($G node id -q 2>/dev/null | cut -d@ -f1)
$G layout assign -z home -c 1T "$NODE" >/dev/null
$G layout apply --version 1 >/dev/null 2>&1 || true  # already applied on re-runs
$G bucket create photos >/dev/null 2>&1 || true
$G key create website >/dev/null 2>&1 || true
$G bucket allow --read --write --owner photos --key website >/dev/null

echo
echo "Done. Put these into Vercel (Settings > Environment Variables):"
$G key info website --show-secret 2>/dev/null | grep -E "Key ID|Secret key" | sed 's/^/  /'
echo "  S3_BUCKET = photos"
echo "  S3_REGION = garage"
