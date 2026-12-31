# /// script
# requires-python = ">=3.12"
# dependencies = ["xynolog~=0.8.5", "pyyaml~=6.0"]
# ///
"""Mark every mention of a person in the biographies of a knowledge base.

Without --confirm it lists what it would read and changes nothing. SKILL.md, beside this
file, says what the skill is for.
"""

import argparse
import asyncio
import os
import sys
from pathlib import Path
from urllib.parse import urlsplit

import yaml
from xynolog.channels import BRIDGED_CHANNELS
from xynolog.client import XynologClient
from xynolog.errors import SignInError
from xynolog.http import DeviceCode, session_from_kept, sign_in_device
from xynolog.identifiers import ResourceId
from xynolog.sign_in_store import FILE_NAME, SignInStore, state_dir, this_system
from xynolog.timing import ClientTiming, TransportTiming
from xynolog.transport import Transport
from xynolog.types import AnnotationsMade, HttpEndpoint, JobDeclined, KbTarget, LinkingJobParams, ResourceDescriptor

PERSON_TYPES = ["Person", "Subject", "Relative", "Acquaintance", "HistoricalFigure"]
READ_BY_DEFAULT = {"Biography", "Subject"}
CONFIG = Path(__file__).parents[2] / ".xyno" / "config.yaml"


async def resources_to_read(client: XynologClient[Transport], ids: list[str]) -> list[ResourceDescriptor]:
    if ids:
        return [await client.browse.resource(ResourceId(id)).fresh() for id in ids]
    page = await client.browse.resources(limit=1000).fresh()
    if page.total > len(page.resources):
        sys.exit(f"The knowledge base has {page.total} resources, more than one page. Name the ones to read.")
    return [resource for resource in page.resources if READ_BY_DEFAULT.intersection(resource.entity_types or [])]


async def mark_people(client: XynologClient[Transport], ids: list[str], types: list[str], confirmed: bool) -> None:
    unknown = set(types) - set(await client.browse.entity_types().fresh())
    if unknown:
        sys.exit(f"The knowledge base has no entity type {', '.join(sorted(unknown))}. Add it, or choose others with --entity-type.")

    resources = await resources_to_read(client, ids)
    if not resources:
        sys.exit("No resource is a Biography or a Subject. Name the ones to read, by id.")

    print(f"{len(resources)} to read, for {', '.join(types)}:")
    for resource in resources:
        print(f"  {resource.id}  {resource.name}")
    if not confirmed:
        print("Nothing was marked. Run it again with --confirm to mark them.")
        return

    total = 0
    for resource in resources:
        job = await client.mark.delegate(
            resource.id,
            LinkingJobParams(motivation="linking", entity_types=types, include_descriptive_references=True),
        )
        if isinstance(job.result, JobDeclined):
            print(f"  {resource.name}: could not be read ({job.result.reason})")
            continue
        if not isinstance(job.made, AnnotationsMade):
            raise TypeError(f"Job {job.metadata.id} does not say how many annotations it made")
        total += job.made.annotations
        print(f"  {resource.name}: {job.made.annotations} marked")
    print(f"{total} marked in all.")


def saved_sign_in(repo: str | None) -> str:
    """The key `xynoros login` keeps this knowledge base's sign-in under."""
    if repo:
        return f"codespace:{repo}"
    domain: str = yaml.safe_load(CONFIG.read_text())["site"]["domain"]
    return f"local:{domain.replace(':', '-')}"


def show_code(code: DeviceCode) -> None:
    print(f"To sign in, open {code.verification_uri_complete or code.verification_uri}", flush=True)
    print(f"and approve the code {code.user_code}", flush=True)


async def main() -> None:
    parser = argparse.ArgumentParser(description="Mark every mention of a person in the biographies of a knowledge base.")
    parser.add_argument("resource", nargs="*", help="the id of a resource to read (default: every Biography and Subject)")
    parser.add_argument(
        "--entity-type", action="append", metavar="NAME", help=f"a type to look for, repeatable (default: {', '.join(PERSON_TYPES)})"
    )
    parser.add_argument("--confirm", action="store_true", help="mark them, not only list what would be read")
    parser.add_argument("--repo", metavar="OWNER/NAME", help="the knowledge base runs in this repository's codespace")
    args = parser.parse_args()

    gateway = urlsplit(os.environ.get("XYNOLOG_API_URL", "http://localhost:4000"))
    if gateway.scheme not in ("http", "https") or not gateway.hostname:
        sys.exit(f"XYNOLOG_API_URL is not an http address: {gateway.geturl()}")
    port = gateway.port or (443 if gateway.scheme == "https" else 80)

    directory = state_dir(
        this_system(),
        home=os.environ.get("HOME") or os.environ.get("USERPROFILE"),
        xdg_state_home=os.environ.get("XDG_STATE_HOME"),
        local_app_data=os.environ.get("LOCALAPPDATA"),
    )
    if directory is None:
        sys.exit("There is no home directory to read the saved sign-in from.")
    key = saved_sign_in(args.repo)
    kept = SignInStore(Path(directory) / FILE_NAME).entry(key)
    endpoint = HttpEndpoint.model_validate({"kind": "http", "host": gateway.hostname, "port": port, "protocol": gateway.scheme})
    kb = KbTarget(id=key, label="mark-people", endpoint=endpoint)
    if await kept.held() is None:
        try:
            await sign_in_device(kb, kept, show_code, timing=TransportTiming())
        except SignInError as error:
            sys.exit(f"Not signed in: {error}")
    async with session_from_kept(
        kb, kept=kept, channels=BRIDGED_CHANNELS, client_timing=ClientTiming(), transport_timing=TransportTiming()
    ) as session:
        await mark_people(session.client, args.resource, args.entity_type or PERSON_TYPES, args.confirm)


if __name__ == "__main__":
    asyncio.run(main())
