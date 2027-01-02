/**
 * Posts (or updates) the company validation comment on a PR.
 *
 * Called from comment-company-validation.yml with a write token, so everything
 * from the PR is treated as data: files are fetched through the API, written to
 * a temporary directory and read by this branch's own validator.
 */

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MARKER = "<!-- validate-companies -->";
const VALIDATOR = join(dirname(fileURLToPath(import.meta.url)), "validate-companies.js");
const COMPANY_FILE = /^(src\/companies\/.*\.md$|company-profiles\/)/;

export default async function run({ github, context, core }) {
  const { owner, repo } = context.repo;
  const { head_sha: headSha, head_branch: headBranch, head_repository: headRepo } =
    context.payload.workflow_run;

  // workflow_run.pull_requests is empty for forks, so look the PR up by branch.
  // Matching the SHA also skips runs that a newer push has superseded.
  const { data: pulls } = await github.rest.pulls.list({
    owner,
    repo,
    state: "open",
    base: "main",
    head: `${headRepo.owner.login}:${headBranch}`,
  });
  const pull = pulls.find((p) => p.head.sha === headSha);
  if (!pull) {
    core.info(`No open PR at ${headSha}; nothing to comment on.`);
    return;
  }

  const changed = await github.paginate(github.rest.pulls.listFiles, {
    owner,
    repo,
    pull_number: pull.number,
    per_page: 100,
  });
  const files = changed.filter(
    (f) => f.status !== "removed" && COMPANY_FILE.test(f.filename),
  );
  if (files.length === 0) {
    core.info("No company files to validate.");
    return;
  }

  const body = buildComment(await validate(files, { github, owner, repo }));
  if (!body) return;

  const comments = await github.paginate(github.rest.issues.listComments, {
    owner,
    repo,
    issue_number: pull.number,
    per_page: 100,
  });
  const existing = comments.find(
    (c) => c.user?.type === "Bot" && c.body?.includes(MARKER),
  );
  const comment = { owner, repo, body: `${MARKER}\n${body}` };

  if (existing) {
    await github.rest.issues.updateComment({ ...comment, comment_id: existing.id });
  } else {
    await github.rest.issues.createComment({ ...comment, issue_number: pull.number });
  }
}

async function validate(files, { github, owner, repo }) {
  const dir = mkdtempSync(join(tmpdir(), "company-validation-"));
  try {
    const paths = [];
    for (const { filename, sha } of files) {
      const { data } = await github.rest.git.getBlob({ owner, repo, file_sha: sha });
      // The validator strips the pr-head/ prefix from the paths it reports.
      const path = join("pr-head", filename);
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), Buffer.from(data.content, "base64"));
      paths.push(path);
    }

    // Exit code 1 means validation errors, which the JSON describes.
    const { stdout, stderr, status } = spawnSync(
      process.execPath,
      [VALIDATOR, ...paths],
      { cwd: dir, encoding: "utf8" },
    );
    if (status !== 0 && status !== 1) {
      throw new Error(`Validator exited with ${status}: ${stderr}`);
    }
    return JSON.parse(stdout);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function buildComment(result) {
  let body = '';

  // Old-format detection
  if (result.oldFormatFiles && result.oldFormatFiles.length > 0) {
    body += '### Thanks for your contribution!\n\n';
    body += 'It looks like your PR uses an older file format. We\'ve updated how company profiles work. ';
    body += 'Please create a new file in `src/companies/` instead.\n\n';
    body += '**Files using the old format:**\n';
    for (const f of result.oldFormatFiles) {
      body += `- \`${f}\`\n`;
    }
    body += '\n<details>\n<summary>New format template</summary>\n\n';
    body += '```markdown\n';
    body += '---\n';
    body += 'title: "Your Company Name"\n';
    body += 'slug: your-company-slug\n';
    body += 'website: https://yourcompany.com\n';
    body += 'careers_url: https://yourcompany.com/careers\n';
    body += 'region: worldwide\n';
    body += 'remote_policy: fully-remote\n';
    body += 'company_size: small\n';
    body += 'technologies:\n';
    body += '  - javascript\n';
    body += '  - python\n';
    body += `addedAt: ${new Date().toISOString().slice(0, 10)}\n`;
    body += '---\n\n';
    body += '> **Note:** set `addedAt` to the date you open your PR. `updatedAt` is managed by maintainers — do not include it.\n\n';
    body += '## Company blurb\n\n';
    body += 'A short description of your company.\n\n';
    body += '## Remote status\n\n';
    body += 'Describe your remote work culture.\n\n';
    body += '## How to apply\n\n';
    body += 'Link to your careers page or application instructions.\n';
    body += '```\n\n';
    body += '</details>\n\n';
    body += 'The filename should be `src/companies/{slug}.md` where `{slug}` matches the `slug` field in the frontmatter.\n\n';
  }

  // Validation results for new-format files
  if (result.summary && result.summary.total > 0) {
    if (result.summary.failed === 0 && result.oldFormatFiles.length === 0) {
      body += '### Company profile validation passed!\n\n';
      body += `All ${result.summary.total} company file(s) look good. Thanks for following the format!\n`;
      if (result.summary.warnings > 0) {
        body += '\n**Warnings:**\n';
        for (const [file, res] of Object.entries(result.files)) {
          for (const w of res.warnings) {
            body += `- \`${file}\`: ${w}\n`;
          }
        }
      }
    } else if (result.summary.failed > 0) {
      if (!body) body += '### Thanks for your contribution!\n\n';
      body += 'The following issues were found with your company profile(s). ';
      body += 'Please fix them and push an update to this PR:\n\n';
      for (const [file, res] of Object.entries(result.files)) {
        if (res.errors.length === 0 && res.warnings.length === 0) continue;
        body += `**\`${file}\`**\n`;
        for (const e of res.errors) {
          body += `- :x: ${e}\n`;
        }
        for (const w of res.warnings) {
          body += `- :warning: ${w}\n`;
        }
        body += '\n';
      }
      body += 'See the [company profile format docs](https://github.com/remoteintech/remote-jobs/blob/main/CLAUDE.md#company-profiles) for reference.\n';
    }
  }

  return body;
}
