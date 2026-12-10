import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");

/**
 * Calculate relative luminance of an sRGB hex color according to WCAG 2.1 specifications.
 */
function getLuminance(hex) {
  const cleanHex = hex.replace("#", "");
  const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
  const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
  const b = parseInt(cleanHex.substring(4, 6), 16) / 255;

  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Calculate contrast ratio between two hex colors.
 */
function getContrastRatio(hex1, hex2) {
  const lum1 = getLuminance(hex1);
  const lum2 = getLuminance(hex2);
  const brighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (brighter + 0.05) / (darker + 0.05);
}

test("WCAG Contrast Verification: Dark-mode text tokens on dark card surface (#0f1926)", () => {
  const darkSurface = "#0f1926";

  const primaryText = "#f8fafc";
  const secondaryText = "#cbd5e1";
  const mutedText = "#94a3b8";
  const cyanAccent = "#38bdf8";
  const alertRed = "#f87171";
  const warningAmber = "#fbbf24";
  const successGreen = "#4ade80";

  const primaryRatio = getContrastRatio(primaryText, darkSurface);
  const secondaryRatio = getContrastRatio(secondaryText, darkSurface);
  const mutedRatio = getContrastRatio(mutedText, darkSurface);
  const cyanRatio = getContrastRatio(cyanAccent, darkSurface);
  const redRatio = getContrastRatio(alertRed, darkSurface);
  const amberRatio = getContrastRatio(warningAmber, darkSurface);
  const greenRatio = getContrastRatio(successGreen, darkSurface);

  // Normal text WCAG AA requires at least 4.5:1
  assert.ok(primaryRatio >= 14.0, `Primary text (${primaryText}) ratio ${primaryRatio.toFixed(2)} exceeds 14:1 (WCAG AAA)`);
  assert.ok(secondaryRatio >= 10.0, `Secondary text (${secondaryText}) ratio ${secondaryRatio.toFixed(2)} exceeds 10:1 (WCAG AAA)`);
  assert.ok(mutedRatio >= 6.0, `Muted text (${mutedText}) ratio ${mutedRatio.toFixed(2)} exceeds 6:1 (WCAG AA/AAA)`);
  assert.ok(cyanRatio >= 7.0, `Cyan accent (${cyanAccent}) ratio ${cyanRatio.toFixed(2)} exceeds 7:1 (WCAG AAA)`);
  assert.ok(redRatio >= 4.5, `Alert red (${alertRed}) ratio ${redRatio.toFixed(2)} meets WCAG AA (>= 4.5:1)`);
  assert.ok(amberRatio >= 8.0, `Warning amber (${warningAmber}) ratio ${amberRatio.toFixed(2)} exceeds 8:1 (WCAG AAA)`);
  assert.ok(greenRatio >= 7.0, `Success green (${successGreen}) ratio ${greenRatio.toFixed(2)} exceeds 7:1 (WCAG AAA)`);
});

test("CSS Contrast Integrity: All major dark-mode components styled with high contrast", () => {
  const cssPath = path.join(REPO_ROOT, "src", "index.css");
  const css = fs.readFileSync(cssPath, "utf-8");

  // 1. Semantic theme tokens
  assert.match(css, /--text-primary:\s*#f8fafc/, "Defines dark mode --text-primary token");
  assert.match(css, /--text-secondary:\s*#cbd5e1/, "Defines dark mode --text-secondary token");
  assert.match(css, /--text-muted:\s*#94a3b8/, "Defines dark mode --text-muted token");

  // Table and profile text
  assert.match(css, /html\.dark table th[\s\S]*?color:\s*#94a3b8/, "Table th has readable contrast in dark mode");
  assert.match(css, /html\.dark table td[\s\S]*?color:\s*#f8fafc/, "Table td has readable light text in dark mode");
  assert.match(css, /html\.dark \.profile-detail b[\s\S]*?color:\s*#f8fafc/, "Profile detail b has light text in dark mode");
});

test("Dashboard overview uses investigation data and links to working tools", () => {
  const dashPath = path.join(REPO_ROOT, "src", "components", "Dashboard", "Dashboard.jsx");
  const dashContent = fs.readFileSync(dashPath, "utf-8");

  assert.match(dashContent, /to="\/dashboard\/investigation"/, "Uses the investigation dispatcher");
  assert.match(dashContent, /showStatus=\{hasInvestigationData\}/, "Shows progress only for an existing investigation");
  assert.match(dashContent, /calculateSarCoverage\(stage1Result\)/, "Coverage comes from an analyzed image");
  assert.match(dashContent, /"GIS Command Map", "\/dashboard\/gis-command-map"/, "Keeps the full interactive map available");
  assert.doesNotMatch(dashContent, /COVERAGE_METRICS|All feeds nominal|Tier 3 active/, "Does not show static coverage or pretend live status");
});

test("Sidebar Layout Integrity: Isolated nav scrolling, clean footer, and no scrollbar overlap", () => {
  const dashPath = path.join(REPO_ROOT, "src", "components", "Dashboard", "Dashboard.jsx");
  const dashContent = fs.readFileSync(dashPath, "utf-8");
  const cssPath = path.join(REPO_ROOT, "src", "index.css");
  const css = fs.readFileSync(cssPath, "utf-8");

  // 1. Dashboard.jsx markup structure
  assert.match(dashContent, /<div className="sidebar-header">/, "Dashboard has dedicated sidebar-header");
  assert.match(dashContent, /<nav className="sidebar-nav"/, "Dashboard has dedicated scrollable sidebar-nav");
  assert.match(dashContent, /<div className="sidebar-footer">/, "Dashboard has dedicated pinned sidebar-footer");
  assert.match(dashContent, /<SidebarAccountMenu/, "Dashboard integrates SidebarAccountMenu component in footer");

  // 2. CSS isolation of scrollbar to nav
  assert.match(css, /\.dashboard-sidebar\s*\{[\s\S]*?display:\s*flex;[\s\S]*?flex-direction:\s*column;/s, "Sidebar is a flex column container");
  assert.match(css, /\.dashboard-sidebar nav,\s*\.dashboard-sidebar \.sidebar-nav\s*\{[\s\S]*?overflow-y:\s*auto;/s, "Nav scrolls independently");
  assert.match(css, /\.dashboard-sidebar \.sidebar-footer\s*\{[\s\S]*?margin-top:\s*auto;[\s\S]*?flex:\s*0 0 auto;/s, "Footer is pinned at the bottom");
});

test("Sidebar Account Menu: Interactive popover, accessibility, and theme integrity", () => {
  const menuComponentPath = path.join(REPO_ROOT, "src", "components", "Dashboard", "SidebarAccountMenu.jsx");
  assert.ok(fs.existsSync(menuComponentPath), "SidebarAccountMenu.jsx exists");

  const menuContent = fs.readFileSync(menuComponentPath, "utf-8");
  const cssPath = path.join(REPO_ROOT, "src", "index.css");
  const css = fs.readFileSync(cssPath, "utf-8");

  // 1. Accessibility and interactive controls
  assert.match(menuContent, /aria-haspopup="menu"/, "Trigger has aria-haspopup");
  assert.match(menuContent, /aria-expanded=\{isOpen\}/, "Trigger reflects aria-expanded");
  assert.match(menuContent, /role="menu"/, "Popover menu has role='menu'");
  assert.match(menuContent, /role="menuitem"/, "Menu items have role='menuitem'");
  assert.match(menuContent, /Escape/, "Handles Escape key to dismiss popover");
  assert.match(menuContent, /handleClickOutside/, "Handles outside clicks to dismiss popover");
  assert.match(menuContent, /ArrowDown/, "Supports keyboard arrow navigation");

  // 2. Navigation items
  assert.match(menuContent, /to="\/dashboard\/profile"/, "Links to Profile");
  assert.match(menuContent, /Log out/, "Provides clean Log out action");

  // 3. Dark mode theme rules
  assert.match(css, /html\.dark \.sidebar-account-trigger[\s\S]*?background:\s*#0f1926/, "Trigger has dark background in dark mode");
  assert.match(css, /html\.dark \.sidebar-account-popover[\s\S]*?background:\s*var\(--field-surface\)/, "Popover uses the themed surface in dark mode");
  assert.match(css, /html\.dark \.sidebar-account-popover[\s\S]*?border:\s*1px solid var\(--field-rule\)/, "Popover uses the themed border in dark mode");
  assert.match(css, /html\.dark \.sidebar-account-item:hover[\s\S]*?background:\s*var\(--field-tint\)/, "Popover items have a tinted hover state in dark mode");
  assert.match(css, /html\.dark \.sidebar-account-item\.signout:hover[\s\S]*?color:\s*#f87171/, "Signout item has high-contrast alert hover state");

  // 4. Ensure pale white/blue (#f1f8fd) is NOT set as dark container background
  const darkMenuSection = css.match(/html\.dark \.sidebar-account-popover[\s\S]*?\{([\s\S]*?)\}/);
  assert.ok(darkMenuSection, "Dark popover CSS rule found");
  assert.doesNotMatch(darkMenuSection[1], /#f1f8fd/, "Dark popover does not contain pale blue background");
});

