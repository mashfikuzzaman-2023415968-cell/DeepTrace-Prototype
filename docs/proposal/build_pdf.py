"""Builds DeepTrace_Proposal.pdf from DeepTrace_Proposal.md (the Markdown is the source; the PDF is generated).

Standard library only, plus Google Chrome (headless) to print and `pdftotext` (poppler) to find page numbers.
Two passes: print once, find the page each section starts on, write those numbers into the contents, print again.

    python3 docs/proposal/build_pdf.py

Supports what the proposal uses: headings, paragraphs, tables, nested lists, block quotes, code blocks, bold,
italic, inline code, links and rules. The title block (everything before the first `## ` heading) becomes the cover.
"""
import html
import re
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC, OUT = HERE / "DeepTrace_Proposal.md", HERE / "DeepTrace_Proposal.pdf"
CHROME = next((c for c in ("google-chrome", "chromium", "chromium-browser") if subprocess.run(["which", c], capture_output=True).returncode == 0), None)

CSS = """
@page { size: A4; margin: 2cm 2cm 2.2cm 2cm;
  @bottom-left { content: "DeepTrace | Project Proposal v3.1"; font: 8.5pt "Noto Sans", sans-serif; color: #4B5563; }
  @bottom-right { content: "Page " counter(page); font: 8.5pt "Noto Sans", sans-serif; color: #4B5563; } }
@page :first { @bottom-left { content: none; } @bottom-right { content: none; } }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: "Noto Sans", "Noto Sans Bengali", "Liberation Sans", sans-serif; font-size: 10pt; line-height: 1.42; color: #1F2937; margin: 0; }
h1 { font-size: 20pt; line-height: 1.2; margin: 0 0 8pt; }
h2 { font-size: 15pt; margin: 0 0 8pt; break-before: page; color: #0E4D3A; }
h2.nobreak { break-before: avoid; }
h3 { font-size: 11.5pt; margin: 12pt 0 4pt; break-after: avoid; }
h4 { font-size: 10.5pt; margin: 10pt 0 3pt; break-after: avoid; }
p { margin: 0 0 6pt; }
ul, ol { margin: 3pt 0 6pt; padding-left: 18pt; }
li { margin-bottom: 2pt; }
table { width: 100%; border-collapse: collapse; margin: 4pt 0 8pt; font-size: 8.8pt; }
th, td { border: 0.6pt solid #9CA3AF; padding: 3pt 5pt; vertical-align: top; text-align: left; }
th { background: #E2EFE8; font-weight: bold; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
blockquote { border-left: 4pt solid #0E4D3A; background: #F3F4F6; margin: 6pt 0 9pt; padding: 6pt 9pt; break-inside: avoid; }
blockquote p:last-child { margin-bottom: 0; }
pre { font-family: "DejaVu Sans Mono", monospace; font-size: 6.5pt; line-height: 1.3; background: #F9FAFB; border: 0.6pt solid #D1D5DB; padding: 5pt; white-space: pre; overflow: hidden; break-inside: avoid; }
code { font-family: "DejaVu Sans Mono", monospace; font-size: 8.6pt; }
a { color: #0E4D3A; text-decoration: none; word-break: break-word; }
hr { border: none; border-top: 0.8pt solid #D1D5DB; margin: 10pt 0; }
.cover h1 { font-size: 24pt; margin-top: 2.5cm; }
.toc { list-style: none; padding: 0; margin: 0; }
.toc li { display: flex; margin: 0 0 2.5pt; }
.toc li .t { flex: none; max-width: 85%; }
.toc li .d { flex: 1; border-bottom: 1pt dotted #6B7280; margin: 0 4pt 4pt; }
.toc li .p { flex: none; min-width: 16pt; text-align: right; }
"""


def inline(s: str) -> str:
    """Bold, italic, inline code and links, on already-escaped text; code spans are protected first."""
    codes: list[str] = []
    s = re.sub(r"`([^`]+)`", lambda m: codes.append(m[1]) or f"\x00{len(codes) - 1}\x00", s)
    s = html.escape(s, quote=False)
    s = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", r'<a href="\2">\1</a>', s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", s)
    return re.sub(r"\x00(\d+)\x00", lambda m: f"<code>{html.escape(codes[int(m[1])], quote=False)}</code>", s)


def slug(text: str) -> str:
    return "s-" + re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:60]


def table(rows: list[str]) -> str:
    cells = [[c.strip() for c in r.strip().strip("|").split("|")] for r in rows]
    head, body = cells[0], [r for r in cells[2:]]
    out = ["<table><thead><tr>", *(f"<th>{inline(c)}</th>" for c in head), "</tr></thead><tbody>"]
    for r in body:
        out += ["<tr>", *(f"<td>{inline(c)}</td>" for c in r), "</tr>"]
    return "".join(out + ["</tbody></table>"])


def lists(lines: list[str]) -> str:
    """Nested lists by indentation; a line that is not an item continues the previous item's text."""
    out: list[str] = []
    stack: list[tuple[int, str]] = []  # (indent, "ul"|"ol") of each open list; every <li> is left open until closed
    for ln in lines:
        m = re.match(r"^(\s*)([-*]|\d+\.)\s+(.*)$", ln)
        if not m:
            out.append(" " + inline(ln.strip()))
            continue
        ind, tag = len(m[1]), "ol" if m[2][0].isdigit() else "ul"
        while stack and stack[-1][0] > ind:
            out.append(f"</li></{stack.pop()[1]}>")
        if stack and stack[-1][0] == ind:
            out.append("</li>")
        else:
            start = f' start="{m[2][:-1]}"' if tag == "ol" and m[2][:-1] != "1" else ""
            out.append(f"<{tag}{start}>")
            stack.append((ind, tag))
        out.append(f"<li>{inline(m[3])}")
    while stack:
        out.append(f"</li></{stack.pop()[1]}>")
    return "".join(out)


def blocks(md: str, toc: list) -> str:
    out, lines, i = [], md.split("\n"), 0
    while i < len(lines):
        ln = lines[i]
        if not ln.strip():
            i += 1
        elif ln.startswith("```"):
            j = i + 1
            while not lines[j].startswith("```"):
                j += 1
            out.append(f"<pre>{html.escape(chr(10).join(lines[i + 1:j]), quote=False)}</pre>")
            i = j + 1
        elif m := re.match(r"^(#{1,4})\s+(.*)$", ln):
            level, text = len(m[1]), m[2].strip()
            sid = slug(text)
            if level in (2, 3) and text != "Contents":
                toc.append((level, text, sid))
            cls = ' class="nobreak"' if text == "Contents" else ""
            out.append(f'<h{level} id="{sid}"{cls}>{inline(text)}</h{level}>')
            i += 1
        elif re.match(r"^-{3,}\s*$", ln):
            out.append("<hr>")
            i += 1
        elif ln.startswith("|"):
            j = i
            while j < len(lines) and lines[j].startswith("|"):
                j += 1
            out.append(table(lines[i:j]))
            i = j
        elif ln.startswith(">"):
            j = i
            while j < len(lines) and lines[j].startswith(">"):
                j += 1
            inner = "\n".join(re.sub(r"^>\s?", "", x) for x in lines[i:j])
            out.append(f"<blockquote>{blocks(inner, [])}</blockquote>")
            i = j
        elif re.match(r"^\s*([-*]|\d+\.)\s+", ln):
            j = i + 1
            while j < len(lines) and lines[j].strip() and (re.match(r"^\s*([-*]|\d+\.)\s+", lines[j]) or lines[j].startswith("  ")):
                j += 1
            out.append(lists(lines[i:j]))
            i = j
        else:
            j = i
            while j < len(lines) and lines[j].strip() and not re.match(r"^(#|\||>|```|\s*([-*]|\d+\.)\s)", lines[j]):
                j += 1
            out.append(f"<p>{inline(' '.join(x.strip() for x in lines[i:j]))}</p>")
            i = max(j, i + 1)
    return "\n".join(out)


def render(md: str, pages: dict[str, int]) -> tuple[str, list]:
    cover, _, rest = md.partition("\n## Contents")
    body_md = rest.split("\n## ", 1)[1] if "\n## " in rest else ""
    toc: list = []
    body = blocks("## " + body_md, toc)
    items = "".join(
        f'<li style="{"font-weight:bold;margin-top:4pt" if lvl == 2 else "padding-left:16pt;font-size:9.4pt"}">'
        f'<span class="t"><a href="#{sid}">{inline(text)}</a></span><span class="d"></span><span class="p">{pages.get(sid, "")}</span></li>'
        for lvl, text, sid in toc)
    doc = (f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>DeepTrace Proposal</title><style>{CSS}</style></head><body>'
           f'<section class="cover">{blocks(cover, [])}</section>'
           f'<h2 id="contents">Contents</h2><ul class="toc">{items}</ul>{body}</body></html>')
    return doc, toc


def print_pdf(doc: str, out: Path) -> None:
    with tempfile.TemporaryDirectory() as d:
        page = Path(d) / "p.html"
        page.write_text(doc, encoding="utf-8")
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", f"--print-to-pdf={out}",
                        "--no-sandbox", page.as_uri()], check=True, capture_output=True, timeout=300)


def find_pages(pdf: Path, toc: list) -> dict[str, int]:
    """The first page, after the contents, whose text holds each heading (pdftotext keeps pages split by form feed)."""
    text = subprocess.run(["pdftotext", "-layout", str(pdf), "-"], capture_output=True, text=True, check=True).stdout
    pages = [re.sub(r"\s+", " ", p) for p in text.split("\f")]
    found, start = {}, 2
    for lvl, title, sid in toc:
        key = re.sub(r"\s+", " ", re.sub(r"[*`]", "", title))[:40]
        for n in range(start, len(pages)):
            if key in pages[n]:
                found[sid] = n + 1
                start = n
                break
    return found


def main() -> int:
    if not CHROME:
        print("Google Chrome or Chromium is needed", file=sys.stderr)
        return 1
    md = SRC.read_text(encoding="utf-8")
    doc, toc = render(md, {})
    print_pdf(doc, OUT)
    pages = find_pages(OUT, toc)
    doc, _ = render(md, pages)
    print_pdf(doc, OUT)
    missing = [t for _, t, s in toc if s not in pages]
    print(f"wrote {OUT.name}: {len(toc)} contents entries, {len(toc) - len(missing)} with page numbers")
    for t in missing[:10]:
        print("  no page found for:", t)
    return 0


if __name__ == "__main__":
    sys.exit(main())
