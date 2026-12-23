#!/usr/bin/env node
'use strict';
/**
 * Sends readers to the firm. Runs after every page is built (package.json
 * "build"), on the built HTML, so it covers every page family at once:
 *
 *  1. every article gets the consultation box near the top, after its short
 *     answer (question pages: after the direct answer; checklists: after the
 *     header);
 *  2. every link to the firm's site is tagged so the firm's own analytics
 *     shows which page sent the reader. No tracking script is added.
 *
 * The link goes to www.wisecovington.com because wisecovington.com redirects
 * there and drops the query string, which would lose the tag (checked
 * 23 Dec 2026). The consultation is called free because the firm's contact
 * page says so: "self-schedule your free and confidential consultation"
 * (read 23 Dec 2026). Promise no outcome and name no state here.
 *
 * Safe to run twice.
 */
const fs = require('fs');
const path = require('path');

const FIRM_CONTACT = 'https://www.wisecovington.com/contact';
const BOX_CLASS = 'firm-consult';
const STYLE_ID = 'firm-consult-style';
const STYLE = `<style id="${STYLE_ID}">.${BOX_CLASS}{margin:20px 0;padding:16px 18px;border:2px solid #5d4634;border-radius:12px;background:#fbf8f3;color:#2f2a26;text-align:left}.${BOX_CLASS} p{margin:0;overflow-wrap:break-word}.${BOX_CLASS} .${BOX_CLASS}-label{margin:0 0 4px;font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:#665f57}.${BOX_CLASS} a{display:inline-block;margin-top:8px;padding:10px 16px;border-radius:8px;background:#5d4634;color:#fff;font-weight:600;text-decoration:none}</style>`;
const BOX = `<aside class="${BOX_CLASS}" aria-label="Attorney advertising"><p class="${BOX_CLASS}-label">Attorney advertising</p><p>Have a horse deal or dispute like this? Wise Covington PLLC is an equine law firm.</p><p><a href="${FIRM_CONTACT}">Schedule a free consultation</a></p></aside>`;

const INTERNAL = new Set(['admin', 'agency']);

/** 'article', 'hub', 'list' or null. `rel` is the path under dist, with / separators. */
function pageKind(rel, html) {
  const parts = rel.split('/');
  if (INTERNAL.has(parts[0]) || parts[parts.length - 1] !== 'index.html') return null;
  // The one topic list page that has no short answer of its own.
  if (rel === 'authority/index.html') return 'list';
  if (/<[^>]+data-answer-summary="true"/.test(html)) return parts[0] === 'hubs' ? 'hub' : 'article';
  if ((parts[0] === 'questions' || parts[0] === 'guides') && parts.length === 3) return 'article';
  return null;
}

function insertionPoint(rel, html) {
  const summary = html.search(/<[^>]+data-answer-summary="true"/);
  const after = (from, closing) => {
    const at = from < 0 ? -1 : html.indexOf(closing, from);
    return at < 0 ? -1 : at + closing.length;
  };
  if (summary >= 0) return after(summary, '</section>');
  if (rel.startsWith('questions/')) return after(html.indexOf('<p class="direct-answer">'), '</p>');
  return after(html.indexOf('<header class="content-header">'), '</header>');
}

function addBox(rel, html) {
  if (!pageKind(rel, html) || html.includes(`class="${BOX_CLASS}"`)) return html;
  const at = insertionPoint(rel, html);
  const head = html.indexOf('</head>');
  if (at < 0 || head < 0 || head > at) {
    throw new Error(`send_readers_to_firm: no place for the consultation box on ${rel}`);
  }
  return html.slice(0, head) + STYLE + html.slice(head, at) + BOX + html.slice(at);
}

/** Campaign name for a page: its last path segment ("home" for the front page). */
function campaignFor(rel) {
  const parts = rel.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '').split('/').filter(Boolean);
  return parts.length ? parts[parts.length - 1] : 'home';
}

function tagFirmLinks(rel, html) {
  return html.replace(/(<a\b[^>]*?\shref=")(https?:\/\/(?:www\.)?wisecovington\.com(?:[/?#][^"]*)?)(")/g, (_m, open, href, close) => {
    const url = new URL(href.replace(/&amp;/g, '&'));
    url.protocol = 'https:';
    url.hostname = 'www.wisecovington.com';
    url.searchParams.set('utm_source', 'horselegalguide');
    url.searchParams.set('utm_medium', 'referral');
    url.searchParams.set('utm_campaign', campaignFor(rel));
    return open + url.toString().replace(/&/g, '&amp;') + close;
  });
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function main(dist = path.resolve(__dirname, '../../dist')) {
  const counts = { articles: 0, hubs: 0, boxed: 0, tagged: 0 };
  for (const file of walk(dist)) {
    const rel = path.relative(dist, file).split(path.sep).join('/');
    if (INTERNAL.has(rel.split('/')[0])) continue;
    const html = fs.readFileSync(file, 'utf8');
    const kind = pageKind(rel, html);
    const next = tagFirmLinks(rel, addBox(rel, html));
    if (kind === 'article') counts.articles += 1;
    if (kind === 'hub') counts.hubs += 1;
    if (kind && next.includes(`class="${BOX_CLASS}"`)) counts.boxed += 1;
    if (next !== html) {
      counts.tagged += 1;
      fs.writeFileSync(file, next);
    }
  }
  if (!counts.articles) throw new Error('send_readers_to_firm: no article pages found in dist');
  console.log(`send_readers_to_firm: ${counts.articles} articles and ${counts.hubs} hubs, ${counts.boxed} carry the consultation box; ${counts.tagged} files changed`);
  return counts;
}

if (require.main === module) main();

module.exports = { FIRM_CONTACT, BOX_CLASS, pageKind, addBox, campaignFor, tagFirmLinks, main };
