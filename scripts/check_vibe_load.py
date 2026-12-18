"""Prove that Mistral Vibe loads the plugin, using Vibe's own loader.

Usage (needs `pip install mistral-vibe`):
    python scripts/check_vibe_load.py

It installs the plugin into a throwaway VIBE_HOME, resolves plugins the way a
Vibe session does, and fails unless the plugin loads with all its skills, no
issues and no unsupported components. It also checks each bare SKILL.md
against Vibe's skill schema (the `install.sh --skills` route).

This uses Vibe's internal Python API, which can change between Vibe releases.
If this script breaks after a Vibe update, check the plugin by hand in the CLI
(/plugins, /skills) before assuming the plugin is at fault.
"""

from __future__ import annotations

import os
from pathlib import Path
import shutil
import sys
import tempfile

PLUGIN = "amadeus-travel-builder"
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "plugins" / PLUGIN


def main() -> int:
    expected = sorted(p.parent.name for p in SRC.glob("skills/*/SKILL.md"))
    if not expected:
        print(f"FAIL: no skills found under {SRC}")
        return 1

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        home = tmp_path / "vibe-home"
        project = tmp_path / "project"
        project.mkdir()
        shutil.copytree(SRC, home / "plugins" / PLUGIN)
        # Vibe reads VIBE_HOME when its paths are first resolved.
        os.environ["VIBE_HOME"] = str(home)
        os.chdir(project)

        from vibe.core.config.harness_files import HarnessFilesManager
        from vibe.core.plugins import NativePluginResolver
        from vibe.core.skills.models import SkillMetadata
        from vibe.core.skills.parser import parse_skill_markdown

        files = HarnessFilesManager(sources=("user", "project")).for_session(project)
        resolved = NativePluginResolver.from_harness_files(
            files, data_root_base=tmp_path / "data"
        ).resolve()

        plugins = [p.name for p in resolved.plugins]
        skills = sorted(resolved.skills)
        want = [f"{PLUGIN}:{name}" for name in expected]
        print("plugins:", plugins)
        print("skills:", skills)
        print("issues:", list(resolved.issues))
        print("unsupported:", list(resolved.unsupported_components))

        ok = (
            plugins == [PLUGIN]
            and skills == want
            and not resolved.issues
            and not resolved.unsupported_components
        )

        for skill_md in sorted(SRC.glob("skills/*/SKILL.md")):
            front, _body = parse_skill_markdown(skill_md.read_text(encoding="utf-8"))
            meta = SkillMetadata.model_validate(front)
            if meta.name != skill_md.parent.name:
                print(f"FAIL: {skill_md} name {meta.name!r} != folder name")
                ok = False

    print("PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
