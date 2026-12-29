#!/bin/sh
# Brings a version to a stage: sudo ./deploy.sh <commit> [stage]
#
# Without a stage it goes to test. The settings of a stage are in <stage>.env next to this script, see the README.
# An older version comes back the same way, with its commit.
set -eu
cd "$(dirname "$0")"

commit=${1:-}
stage=${2:-test}
if [ ${#commit} -ne 40 ] || [ $# -gt 2 ]; then
  echo "Usage: $0 <full SHA of the commit> [stage, default: test]" >&2
  exit 1
fi
if [ ! -f "./$stage.env" ]; then
  echo "Unknown stage $stage: there is no $stage.env" >&2
  exit 1
fi

set -a
. "./$stage.env"
IMAGE_TAG=$commit
set +a

# If an image does not exist, this stops before anything has changed
for image in web api; do
  docker pull --quiet "ghcr.io/dennisjagut/showmanager-$image:$commit"
done

# Keep the database as it is now, a new version may change it. There is none before the first start.
if docker volume inspect "${APP}_data" >/dev/null 2>&1; then
  backup=$(date +%Y-%m-%d-%H%M%S).db
  mkdir -p "backups/$stage"
  rm -f "backups/$stage/unfinished"
  chmod 700 backups
  docker run --rm --interactive --user root --network none \
    --volume "${APP}_data:/data:ro" --volume "$PWD/backups/$stage:/backups" \
    "ghcr.io/dennisjagut/showmanager-api:$commit" python - /backups/unfinished <<'PYTHON'
import sqlite3
import sys

copy = sqlite3.connect(sys.argv[1])
sqlite3.connect("file:/data/showmanager.db?mode=ro", uri=True).backup(copy)
if copy.execute("pragma integrity_check").fetchone()[0] != "ok":
    sys.exit("The copy of the database is damaged")
PYTHON
  mv "backups/$stage/unfinished" "backups/$stage/$backup"
  # For the owner of this folder, so it can be downloaded without root
  chown -R "$(stat -c %u:%g .)" backups
  ls "backups/$stage"/*.db | head -n -20 | xargs -r rm --
  echo "database saved: backups/$stage/$backup"
fi

docker stack deploy --detach=false --compose-file stack.yml "$APP"

# If the new version does not start, Docker goes back to the old one
for image in web api; do
  case $(docker service inspect --format '{{.Spec.TaskTemplate.ContainerSpec.Image}}' "${APP}_$image") in
    *":$commit"*) ;;
    *) echo "FAILED: $image did not start, $stage still runs the old version" >&2; exit 1 ;;
  esac
done

# All stages are on one server, so make sure that the others are still there as well
for env in ./*.env; do
  domain=$(. "$env" && echo "$DOMAIN")
  for path in /login /api/v1/auth/status; do
    if ! curl --fail --silent --max-time 5 --retry 15 --retry-delay 2 --retry-all-errors --output /dev/null "https://$domain$path"; then
      echo "FAILED: https://$domain$path is not reachable" >&2
      exit 1
    fi
  done
  echo "ok: https://$domain"
done
echo "$stage runs $commit"
