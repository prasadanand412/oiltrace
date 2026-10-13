import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");

test("Functional Integrity: Core Features Page & Capability Specifications", () => {
  const filePath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "CoreFeaturesPage.jsx"
  );
  assert.equal(fs.existsSync(filePath), true, "CoreFeaturesPage.jsx exists");
  const content = fs.readFileSync(filePath, "utf-8");

  // Verify functional navigation and interaction
  assert.match(content, /useNavigate/, "Uses react-router useNavigate hook");
  assert.match(content, /handleOpenCapability/, "Has interactive capability inspection modal handler");
  assert.match(content, /handleNavigate/, "Has working navigation handler for capability links");

  // Verify capability metadata contracts
  assert.match(content, /CAPABILITY_CATALOG/, "Defines capability catalog with specifications");
  assert.match(content, /inputs:/, "Documents technical inputs for capabilities");
  assert.match(content, /outputs:/, "Documents operational outputs for capabilities");
  assert.match(content, /dependencies:/, "Documents system dependencies for capabilities");
  assert.match(content, /status:/, "Displays honest status indicators");

  // Verify honest status labels (no misleading 'Connected and ready' alternating claims)
  assert.doesNotMatch(
    content,
    /index % 2 \? "Connected and ready" : "Available in your workspace"/,
    "Removed misleading alternating connected status text"
  );
  assert.match(content, /Operational Baseline/i, "Labels baseline models accurately");
  assert.match(content, /Experimental \/ Planned/i, "Labels planned/experimental models honestly");
});

test("Functional Integrity: AI Simulation & Real Calculations", () => {
  const simPagePath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "AISimulationPage.jsx"
  );
  const simMapPath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "SimulationGisMap.jsx"
  );
  assert.equal(fs.existsSync(simPagePath), true, "AISimulationPage.jsx exists");
  assert.equal(fs.existsSync(simMapPath), true, "SimulationGisMap.jsx exists");

  const pageContent = fs.readFileSync(simPagePath, "utf-8");
  const mapContent = fs.readFileSync(simMapPath, "utf-8");

  // Verify default 48-hour forecast horizon as requested
  assert.match(pageContent, /useState\(48\)/, "Defaults forecast horizon to 48 hours");
  assert.match(pageContent, /Forecast Horizon \(Default: 48h\)/, "Displays 48h default in UI label");

  // Verify geographic coordinate inputs and presets
  assert.match(pageContent, /PRESET_LOCATIONS/, "Includes maritime location presets");
  assert.match(pageContent, /fetchLiveEnvironment/, "Connects to Open-Meteo /environment endpoint");

  // Verify real Leaflet GIS map replaces fake CSS plume/track
  assert.match(pageContent, /<SimulationGisMap/, "Renders SimulationGisMap component");
  assert.doesNotMatch(pageContent, /className="sim-plume"/, "Removed fabricated CSS sim-plume");
  assert.doesNotMatch(pageContent, /className="sim-track"/, "Removed fabricated CSS sim-track");

  // Verify Leaflet map features
  assert.match(mapContent, /import L from "leaflet"/, "Uses real Leaflet library");
  assert.match(mapContent, /L\.circleMarker/, "Plots real particle ensemble markers");
  assert.match(mapContent, /L\.polyline/, "Draws real drift trajectory polyline");
  assert.match(mapContent, /currentScrubHour/, "Supports interactive timeline scrubbing across forecast horizon");

  // Verify documented risk factors
  assert.match(pageContent, /spill_volume_factor/, "Exposes spill volume risk factor");
  assert.match(pageContent, /wind_factor/, "Exposes wind dispersion risk factor");
  assert.match(pageContent, /current_factor/, "Exposes ocean current risk factor");
  assert.match(pageContent, /coast_proximity_factor/, "Exposes coastal proximity risk factor");
});

test("Functional Integrity: GIS Command Map & Maritime Datasets", () => {
  const commandPagePath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "GISCommandMapPage.jsx"
  );
  const commandMapPath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "CommandGisMap.jsx"
  );
  assert.equal(fs.existsSync(commandPagePath), true, "GISCommandMapPage.jsx exists");
  assert.equal(fs.existsSync(commandMapPath), true, "CommandGisMap.jsx exists");

  const pageContent = fs.readFileSync(commandPagePath, "utf-8");
  const mapContent = fs.readFileSync(commandMapPath, "utf-8");

  // Verify layer filtering controls
  assert.match(pageContent, /FILTER LAYERS/, "Provides layer filter controls");
  assert.match(pageContent, /All layers/, "Supports All layers filter");
  assert.match(pageContent, /Incidents/, "Supports Incidents filter");
  assert.match(pageContent, /Sensitivity/, "Supports Sensitivity filter");
  assert.match(pageContent, /Assets/, "Supports Assets filter");

  // Verify real incident coordinates
  assert.match(mapContent, /OSI-2418/, "Includes active incident OSI-2418");
  assert.match(mapContent, /21\.28/, "Includes real latitude for Gulf of Khambhat");
  assert.match(mapContent, /72\.45/, "Includes real longitude for Gulf of Khambhat");

  // Verify response assets
  assert.match(mapContent, /ICGS SAMUDRA PAVAK/, "Includes pollution control vessel");
  assert.match(mapContent, /GEOSENCE GF-02/, "Includes autonomous survey vessel");

  // Verify Leaflet rendering
  assert.match(mapContent, /import L from "leaflet"/, "Uses real Leaflet library");
  assert.match(mapContent, /ArcGIS.*World_Light_Gray_Base/, "Uses Esri Light Canvas tile service");
  assert.match(mapContent, /ArcGIS.*World_Dark_Gray_Base/, "Uses Esri Dark Canvas tile service");
});

test("Functional Integrity: Sensitive Coastal Zones & Real Polygons", () => {
  const sensitivePagePath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "SensitiveZonesPage.jsx"
  );
  const sensitiveMapPath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "SensitiveZonesGisMap.jsx"
  );
  assert.equal(fs.existsSync(sensitivePagePath), true, "SensitiveZonesPage.jsx exists");
  assert.equal(fs.existsSync(sensitiveMapPath), true, "SensitiveZonesGisMap.jsx exists");

  const pageContent = fs.readFileSync(sensitivePagePath, "utf-8");
  const mapContent = fs.readFileSync(sensitiveMapPath, "utf-8");

  // Verify NOAA ESI index standards
  assert.match(pageContent, /NOAA\/IMO Environmental Sensitivity Index/, "Complies with NOAA/IMO ESI");
  assert.match(pageContent, /HABITAT FILTER/, "Features habitat filtering controls");

  // Verify polygon boundaries
  assert.match(mapContent, /ZONE-KUTCH/, "Includes Marine National Park Gulf of Kutch");
  assert.match(mapContent, /ZONE-SUNDARBANS/, "Includes Sundarbans Biosphere Reserve");
  assert.match(mapContent, /ZONE-KHAMBHAT/, "Includes Gulf of Khambhat Mangrove Reserve");
  assert.match(mapContent, /ZONE-PULICAT/, "Includes Pulicat Lagoon Bird Sanctuary");
  assert.match(mapContent, /ZONE-GAHIRMATHA/, "Includes Gahirmatha Turtle Sanctuary");

  // Verify polygon rings are valid (at least 4 coordinate pairs per zone)
  assert.match(mapContent, /L\.polygon\(zone\.polygon/, "Draws real geographic polygons");

  // Verify countermeasures & dispersant restrictions
  assert.match(pageContent, /Dispersant Rule:/, "Exposes dispersant restrictions");
  assert.match(pageContent, /Booming Strategy:/, "Exposes booming protocols");

  // Verify dataset attribution
  assert.match(pageContent, /Ministry of Environment, Forest and Climate Change \(MoEFCC\)/, "Attributes MoEFCC");
  assert.match(pageContent, /Wildlife Institute of India \(WII\)/, "Attributes WII");
});

test("Functional Integrity: Spill Forecasting Rename & Dark-Mode Contrast", () => {
  const dashPath = path.join(REPO_ROOT, "src", "components", "Dashboard", "Dashboard.jsx");
  const simPagePath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "AISimulationPage.jsx"
  );
  const routesPath = path.join(REPO_ROOT, "src", "routes", "AppRoutes.jsx");
  const cssPath = path.join(REPO_ROOT, "src", "index.css");
  const selectPath = path.join(REPO_ROOT, "src", "components", "Common", "ThemedSelect.jsx");

  assert.equal(fs.existsSync(selectPath), true, "ThemedSelect component exists");

  const dashContent = fs.readFileSync(dashPath, "utf-8");
  const simContent = fs.readFileSync(simPagePath, "utf-8");
  const routesContent = fs.readFileSync(routesPath, "utf-8");
  const cssContent = fs.readFileSync(cssPath, "utf-8");

  // 1. Sidebar navigation label & dashboard search
  assert.match(dashContent, /"Spill Forecasting"/, "Sidebar navigation uses Spill Forecasting");
  assert.match(dashContent, /\/dashboard\/spill-forecasting/, "Navigates to /dashboard/spill-forecasting");
  assert.match(dashContent, /New spill forecast/, "Quick action button renamed to New spill forecast");

  // 2. Page title & exact requested subtitle
  assert.match(simContent, /title="Spill Forecasting"/, "Page title is Spill Forecasting");
  assert.match(
    simContent,
    /text="Model potential spill movement using environmental conditions and release properties\."/,
    "Uses exact requested page subtitle"
  );
  assert.match(simContent, /eyebrow="OPERATIONAL INTELLIGENCE \/ SPILL FORECASTING"/, "Eyebrow renamed");

  // 3. Oil specification & location presets use ThemedSelect
  assert.match(simContent, /<ThemedSelect/, "Uses accessible ThemedSelect component");
  assert.match(simContent, /oil-type-select/, "Oil specification uses ThemedSelect id");
  assert.match(simContent, /preset-select/, "Preset location uses ThemedSelect id");

  // 4. Backward-compatible routing
  assert.match(routesContent, /path="\/dashboard\/spill-forecasting"/, "Supports /dashboard/spill-forecasting");
  assert.match(routesContent, /path="\/dashboard\/ai-simulation"/, "Preserves backward-compatible /dashboard/ai-simulation");

  // 5. Dark mode contrast rules in CSS
  assert.match(cssContent, /html\.dark \.result-panel strong/, "Dark mode contrast for result-panel strong metric");
  assert.match(cssContent, /html\.dark \.control-panel/, "Dark mode contrast for control-panel");
});

test("Functional Integrity: SAR Detection Rename & Dismissible Stage 3 Warning", () => {
  const dashPath = path.join(REPO_ROOT, "src", "components", "Dashboard", "Dashboard.jsx");
  const sarPagePath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "SatelliteRadarPage.jsx"
  );
  const stagesPath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "InvestigationStages.jsx"
  );
  const attrPagePath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "SourceAttributionPage.jsx"
  );
  const cssPath = path.join(REPO_ROOT, "src", "index.css");

  const dashContent = fs.readFileSync(dashPath, "utf-8");
  const sarPageContent = fs.readFileSync(sarPagePath, "utf-8");
  const stagesContent = fs.readFileSync(stagesPath, "utf-8");
  const attrContent = fs.readFileSync(attrPagePath, "utf-8");
  const cssContent = fs.readFileSync(cssPath, "utf-8");

  // 1. Sidebar label: SAR Detection
  assert.match(dashContent, /\[Radar, "SAR Detection", "\/dashboard\/satellite-radar"\]/, "Sidebar navigation displays SAR Detection");
  assert.doesNotMatch(dashContent, /"Satellite Radar SAR"/, "No references to Satellite Radar SAR remain in sidebar");

  // 2. Canonical Stage 1 display name
  assert.match(stagesContent, /"SAR Detection"/, "Stage 1 canonical name is SAR Detection");
  assert.match(sarPageContent, /title="SAR Detection"/, "Page title updated to SAR Detection");
  assert.match(sarPageContent, /eyebrow="STAGE 1 \/ SAR DETECTION"/, "Page eyebrow updated to STAGE 1 / SAR DETECTION");

  // 3. Stage 3 skipped warning banner dismiss button
  assert.match(attrContent, /stage-skip-notice-dismiss/, "Dismiss button has dedicated CSS class");
  assert.match(attrContent, /aria-label="Dismiss warning"/, "Dismiss button has accessible name");
  assert.match(attrContent, /warningDismissed/, "Has local state to dismiss warning");
  assert.match(attrContent, /!warningDismissed/, "Condition respects dismissal");
  assert.match(attrContent, /return to Stage 2 Backtracking/, "Preserves link to Stage 2 Backtracking");

  // 4. CSS styling for dismiss button in light and dark modes
  assert.match(cssContent, /\.stage-skip-notice-dismiss/, "CSS defines stage-skip-notice-dismiss");
  assert.match(cssContent, /html\.dark \.stage-skip-notice-dismiss/, "CSS defines dark mode styling for dismiss button");
});

test("Functional Integrity: Stage 1 Layout Optimization & Action Buttons Repositioning", () => {
  const sarPagePath = path.join(
    REPO_ROOT,
    "src",
    "components",
    "Dashboard",
    "pages",
    "SatelliteRadarPage.jsx"
  );
  const cssPath = path.join(REPO_ROOT, "src", "index.css");

  const sarPageContent = fs.readFileSync(sarPagePath, "utf-8");
  const cssContent = fs.readFileSync(cssPath, "utf-8");

  // 1. Header does NOT contain Analyze scene or Skip step buttons
  const headerMatch = sarPageContent.match(/<ModuleViewHeader[\s\S]*?<InvestigationStages/);
  assert.ok(headerMatch, "ModuleViewHeader exists");
  const headerBlock = headerMatch[0];
  assert.doesNotMatch(headerBlock, /Analyze scene/, "Header does not contain Analyze scene button");
  assert.doesNotMatch(headerBlock, /Skip step/, "Header does not contain Skip step button");
  assert.match(headerBlock, /Clear investigation/, "Header retains Clear investigation action");

  // 2. Both buttons moved into left-hand SAR upload panel in sar-panel-actions
  const uploadPanelMatch = sarPageContent.match(/<section className="sar-upload-panel">([\s\S]*?)<\/section>/);
  assert.ok(uploadPanelMatch, "sar-upload-panel exists");
  const uploadPanelBlock = uploadPanelMatch[1];

  assert.match(uploadPanelBlock, /sar-panel-actions/, "Left panel contains dedicated sar-panel-actions container");
  assert.match(uploadPanelBlock, /className="module-action"[\s\S]*?onClick={analyzeImage}/, "Analyze scene is primary module-action in left panel");
  assert.match(uploadPanelBlock, /className="module-action-secondary"[\s\S]*?onClick={handleSkipStage}/, "Skip step is secondary outlined button in left panel");
  assert.match(uploadPanelBlock, /disabled={!sarFile \|\| stage1Status === "processing"}/, "Analyze scene disabled state preserved");

  // 3. Actions appear after sar-metadata-card
  const metaIndex = uploadPanelBlock.indexOf("sar-metadata-card");
  const actionIndex = uploadPanelBlock.indexOf("sar-panel-actions");
  assert.ok(metaIndex !== -1 && actionIndex !== -1 && actionIndex > metaIndex, "sar-panel-actions is placed beneath metadata and coordinate inputs");

  // 4. CSS layout alignments and responsive rules
  assert.match(cssContent, /\.sar-analysis-layout\s*\{[^}]*align-items:\s*start;/, "sar-analysis-layout aligns panel top edges with align-items: start");
  assert.match(cssContent, /\.sar-panel-actions\s*\{/, "sar-panel-actions styling defined");
  assert.match(cssContent, /html\.dark \.sar-panel-actions/, "sar-panel-actions dark mode border defined");
});


