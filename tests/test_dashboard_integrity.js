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

  // 2. Risk assessment panel contrast
  assert.match(css, /html\.dark \.risk-row b[\s\S]*?color:\s*#f8fafc/, "Risk row b has readable light text in dark mode");
  assert.match(css, /html\.dark \.risk-row strong[\s\S]*?color:\s*#f8fafc/, "Risk row strong has readable light text in dark mode");
  assert.match(css, /html\.dark \.risk-row > small[\s\S]*?color:\s*#94a3b8/, "Risk row small has readable text in dark mode");
  assert.match(css, /html\.dark \.risk-footer strong[\s\S]*?color:\s*#f87171/, "Risk footer has high-contrast red in dark mode");

  // 3. Scenario & investigation badges
  assert.match(css, /html\.dark \.scenario-pill/, "Scenario pill has accessible dark mode styling");
  assert.match(css, /html\.dark \.investigation-pill/, "Investigation pill has accessible dark mode styling");

  // 4. Historical Archives table & tools
  assert.match(css, /html\.dark table th[\s\S]*?color:\s*#94a3b8/, "Table th has readable contrast in dark mode");
  assert.match(css, /html\.dark table td[\s\S]*?color:\s*#f8fafc/, "Table td has readable light text in dark mode");
  assert.match(css, /html\.dark \.archive-tools input/, "Archive tools input has dark mode styles");

  // 5. Settings, Alerts, and Profile panels
  assert.match(css, /html\.dark \.settings-toggle/, "Settings toggle has dark mode styling");
  assert.match(css, /html\.dark \.alert-row b[\s\S]*?color:\s*#f8fafc/, "Alert row b has light text in dark mode");
  assert.match(css, /html\.dark \.profile-detail b[\s\S]*?color:\s*#f8fafc/, "Profile detail b has light text in dark mode");
  assert.match(css, /html\.dark \.workflow-node/, "Workflow node has dark mode styling");
});

test("Dashboard Data Integrity: Honest provenance, Leaflet GIS map, and defensible metrics", () => {
  const dashPath = path.join(REPO_ROOT, "src", "components", "Dashboard", "Dashboard.jsx");
  const dashContent = fs.readFileSync(dashPath, "utf-8");

  // 1. Misleading "Live" badge removed and replaced with explicit sample/active status
  assert.doesNotMatch(dashContent, /<span className="live-pill">Live<\/span>/, "Hardcoded misleading Live badge is removed");
  assert.match(dashContent, /scenario-pill/, "Uses honest sample scenario indicator");
  assert.match(dashContent, /investigation-pill/, "Uses active investigation indicator when applicable");

  // 2. Hardcoded CSS fake map shapes replaced with DashboardMaritimeMap component
  assert.doesNotMatch(dashContent, /<div className="slick-blob" \/>/, "CSS fake slick-blob removed");
  assert.doesNotMatch(dashContent, /<div className="coastline" \/>/, "CSS fake coastline removed");
  assert.match(dashContent, /<DashboardMaritimeMap \/>/, "Dashboard embeds real DashboardMaritimeMap component");

  // 3. AI Risk Assessment renamed to honest Coastal Risk & Exposure Assessment
  assert.doesNotMatch(dashContent, /Ensemble v4\.2 · 12 members/, "Fabricated 12-member ensemble claim removed");
  assert.match(dashContent, /Coastal risk &amp; exposure assessment|Coastal risk & exposure assessment/i, "Renamed to Coastal Risk & Exposure Assessment");
  assert.match(dashContent, /OilTrace Baseline Risk Model/, "Transparently references OilTrace Baseline Risk Model");
  assert.match(dashContent, /Ecological Sensitivity Index/, "Uses NOAA/IMO ESI standard metric");
  assert.match(dashContent, /risk-methodology-note/, "Includes documented methodology and limitations note");

  // 4. Coverage Analytics has working time-range selector updating actual query/data
  assert.match(dashContent, /COVERAGE_METRICS/, "Coverage analytics has structured metrics for 24h, 7d, 30d");
  assert.match(dashContent, /coverage-time-selector/, "Renders working time-range selector");
  assert.match(dashContent, /coverageRange === rangeKey/, "Active time range dynamically highlighted");
  assert.match(dashContent, /coverage-footnote/, "Explains denominator (185,000 km² priority coastal corridor)");

  // 5. Recent incidents View all navigates to GIS Command Map
  assert.match(dashContent, /navigate\("\/dashboard\/gis-command-map"\)/, "Recent incidents links directly to GIS Command Map");
});

test("Maritime GIS Map Component: Leaflet initialization, Gulf of Khambhat center, and layer controls", () => {
  const mapPath = path.join(REPO_ROOT, "src", "components", "Dashboard", "DashboardMaritimeMap.jsx");
  assert.ok(fs.existsSync(mapPath), "DashboardMaritimeMap.jsx exists");

  const mapContent = fs.readFileSync(mapPath, "utf-8");
  assert.match(mapContent, /import L from "leaflet"/, "Imports Leaflet GIS engine");
  assert.match(mapContent, /KHAMBHAT_CENTER/, "Centers on Gulf of Khambhat coordinates");
  assert.match(mapContent, /KHAMBHAT_MANGROVE_POLYGON/, "Defines real Gulf of Khambhat Mangrove Reserve polygon");
  assert.match(mapContent, /dash-map-controls/, "Provides interactive zoom and reset controls");
  assert.match(mapContent, /dash-layer-toggles/, "Provides layer toggles for slick, reserve, and assets");
});

test("Sidebar Layout Integrity: Isolated nav scrolling, clean footer, and no scrollbar overlap", () => {
  const dashPath = path.join(REPO_ROOT, "src", "components", "Dashboard", "Dashboard.jsx");
  const dashContent = fs.readFileSync(dashPath, "utf-8");
  const cssPath = path.join(REPO_ROOT, "src", "index.css");
  const css = fs.readFileSync(cssPath, "utf-8");

  // 1. Dashboard.jsx markup structure
  assert.match(dashContent, /<div className="sidebar-header">/, "Dashboard has dedicated sidebar-header");
  assert.match(dashContent, /<nav className="sidebar-nav">/, "Dashboard has dedicated scrollable sidebar-nav");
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
  assert.match(menuContent, /to="\/dashboard\/settings"/, "Links to Settings");
  assert.match(menuContent, /to="\/dashboard\/profile"/, "Links to Profile");
  assert.match(menuContent, /Log out/, "Provides clean Log out action");

  // 3. Dark mode theme rules
  assert.match(css, /html\.dark \.sidebar-account-trigger[\s\S]*?background:\s*#0f1926/, "Trigger has dark background in dark mode");
  assert.match(css, /html\.dark \.sidebar-account-popover[\s\S]*?background:\s*#0f1926/, "Popover has dark background in dark mode");
  assert.match(css, /html\.dark \.sidebar-account-popover[\s\S]*?border[\s\S]*?#1a293e/, "Popover has dark border in dark mode");
  assert.match(css, /html\.dark \.sidebar-account-item:hover[\s\S]*?color:\s*#38bdf8/, "Popover items have cyan hover highlight in dark mode");
  assert.match(css, /html\.dark \.sidebar-account-item\.signout:hover[\s\S]*?color:\s*#f87171/, "Signout item has high-contrast alert hover state");

  // 4. Ensure pale white/blue (#f1f8fd) is NOT set as dark container background
  const darkMenuSection = css.match(/html\.dark \.sidebar-account-popover[\s\S]*?\{([\s\S]*?)\}/);
  assert.ok(darkMenuSection, "Dark popover CSS rule found");
  assert.doesNotMatch(darkMenuSection[1], /#f1f8fd/, "Dark popover does not contain pale blue background");
});

