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
