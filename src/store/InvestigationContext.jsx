import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { EXAMPLE_SPILL_OBSERVATION } from "../data/exampleSpill";

const InvestigationContext = createContext(null);

export function InvestigationProvider({ children }) {
  // Active workflow stage: "sar" (Stage 1), "backtrack" (Stage 2), "attribution" (Stage 3), "complete"
  const [activeStage, setActiveStage] = useState("sar");

  // Workflow skip flags per stage (does not fabricate results, preserves entered data)
  const [skippedStages, setSkippedStages] = useState({
    sar: false,
    backtrack: false,
    attribution: false,
  });

  // Overall workflow completion status flag
  const [workflowCompleted, setWorkflowCompleted] = useState(false);

  // Stage 1 SAR State
  const [sarFile, setSarFile] = useState(null);
  const [sarPreviewUrl, setSarPreviewUrl] = useState("");
  const [sarFileName, setSarFileName] = useState("");
  const [stage1Result, setStage1Result] = useState(null);
  const [stage1Status, setStage1Status] = useState("idle");
  const [stage1Error, setStage1Error] = useState("");
  const [detectionDetails, setDetectionDetails] = useState(EXAMPLE_SPILL_OBSERVATION);
  const [detectionEdited, setDetectionEdited] = useState(false);

  // Stage 2 Backtracking State
  const [backtrackResult, setBacktrackResult] = useState(null);

  // Stage 3 Attribution State
  const [attributionResult, setAttributionResult] = useState(null);

  // Safe preview URL management
  const updateSarImage = useCallback((file, previewUrl, fileName) => {
    setSarPreviewUrl((prevUrl) => {
      if (prevUrl && prevUrl.startsWith("blob:") && prevUrl !== previewUrl) {
        URL.revokeObjectURL(prevUrl);
      }
      return previewUrl || "";
    });
    setSarFile(file || null);
    setSarFileName(fileName || (file ? file.name : ""));
  }, []);

  const replaceSarImage = useCallback(
    (file, previewUrl, fileName) => {
      updateSarImage(file, previewUrl, fileName);
      setStage1Result(null);
      setStage1Status("idle");
      setStage1Error("");
      setBacktrackResult(null);
      setAttributionResult(null);
    },
    [updateSarImage],
  );

  const clearInvestigation = useCallback(() => {
    setSarPreviewUrl((prevUrl) => {
      if (prevUrl && prevUrl.startsWith("blob:")) {
        URL.revokeObjectURL(prevUrl);
      }
      return "";
    });
    setSarFile(null);
    setSarFileName("");
    setStage1Result(null);
    setStage1Status("idle");
    setStage1Error("");
    setDetectionDetails(EXAMPLE_SPILL_OBSERVATION);
    setDetectionEdited(false);
    setBacktrackResult(null);
    setAttributionResult(null);
    setSkippedStages({ sar: false, backtrack: false, attribution: false });
    setActiveStage("sar");
    setWorkflowCompleted(false);
  }, []);

  const clearDownstreamResults = useCallback(() => {
    setBacktrackResult(null);
    setAttributionResult(null);
    setWorkflowCompleted(false);
  }, []);

  const updateDetectionDetails = useCallback((changes) => {
    setDetectionDetails((current) => ({ ...current, ...changes }));
    setDetectionEdited(true);
    clearDownstreamResults();
  }, [clearDownstreamResults]);

  const resetDetectionDetails = useCallback(() => {
    setDetectionDetails(EXAMPLE_SPILL_OBSERVATION);
    setDetectionEdited(false);
    clearDownstreamResults();
  }, [clearDownstreamResults]);

  // Skip a workflow stage without fabricating results or clearing entered data
  const skipStage = useCallback((stageKey) => {
    setSkippedStages((prev) => ({ ...prev, [stageKey]: true }));
    if (stageKey === "sar") {
      setActiveStage("backtrack");
    } else if (stageKey === "backtrack") {
      setActiveStage("attribution");
    } else if (stageKey === "attribution") {
      setActiveStage("complete");
      setWorkflowCompleted(true);
    }
  }, []);

  // Revisit or unskip a stage
  const unskipStage = useCallback((stageKey) => {
    setSkippedStages((prev) => ({ ...prev, [stageKey]: false }));
  }, []);

  // Returns clear workflow status: 'completed' | 'skipped' | 'in_progress' | 'not_started'
  const getStageStatus = useCallback(
    (stageKey) => {
      if (stageKey === "sar") {
        if (stage1Result) return "completed";
        if (skippedStages.sar) return "skipped";
        if (activeStage === "sar") return "in_progress";
        return "not_started";
      }
      if (stageKey === "backtrack") {
        if (backtrackResult) return "completed";
        if (skippedStages.backtrack) return "skipped";
        if (activeStage === "backtrack") return "in_progress";
        return "not_started";
      }
      if (stageKey === "attribution") {
        if (attributionResult) return "completed";
        if (skippedStages.attribution) return "skipped";
        if (activeStage === "attribution") return "in_progress";
        return "not_started";
      }
      return "not_started";
    },
    [stage1Result, backtrackResult, attributionResult, skippedStages, activeStage],
  );

  const hasInvestigationData = useMemo(() => {
    return Boolean(
      sarFile ||
        sarPreviewUrl ||
        stage1Result ||
        backtrackResult ||
        attributionResult ||
        detectionEdited ||
        skippedStages.sar ||
        skippedStages.backtrack ||
        skippedStages.attribution,
    );
  }, [
    sarFile,
    sarPreviewUrl,
    stage1Result,
    backtrackResult,
    attributionResult,
    detectionEdited,
    skippedStages,
  ]);

  const hasActiveDetection = useMemo(() => {
    return Boolean(stage1Result || backtrackResult || attributionResult);
  }, [stage1Result, backtrackResult, attributionResult]);

  const value = useMemo(
    () => ({
      // Active stage and workflow controls
      activeStage,
      setActiveStage,
      skippedStages,
      skipStage,
      unskipStage,
      getStageStatus,
      workflowCompleted,
      setWorkflowCompleted,

      // Stage 1
      sarFile,
      sarPreviewUrl,
      sarFileName,
      stage1Result,
      setStage1Result,
      stage1Status,
      setStage1Status,
      stage1Error,
      setStage1Error,
      detectionDetails,
      updateDetectionDetails,
      resetDetectionDetails,
      updateSarImage,
      replaceSarImage,

      // Stage 2 & 3
      backtrackResult,
      setBacktrackResult,
      attributionResult,
      setAttributionResult,
      clearDownstreamResults,

      // Global actions & flags
      clearInvestigation,
      hasInvestigationData,
      hasActiveDetection,
    }),
    [
      activeStage,
      skippedStages,
      skipStage,
      unskipStage,
      getStageStatus,
      workflowCompleted,
      sarFile,
      sarPreviewUrl,
      sarFileName,
      stage1Result,
      stage1Status,
      stage1Error,
      detectionDetails,
      updateDetectionDetails,
      resetDetectionDetails,
      updateSarImage,
      replaceSarImage,
      backtrackResult,
      attributionResult,
      clearDownstreamResults,
      clearInvestigation,
      hasInvestigationData,
      hasActiveDetection,
    ],
  );

  return <InvestigationContext.Provider value={value}>{children}</InvestigationContext.Provider>;
}

// This hook is intentionally colocated with its provider to keep investigation
// state small and private to the dashboard workflow.
// eslint-disable-next-line react-refresh/only-export-components
export function useInvestigation() {
  const context = useContext(InvestigationContext);
  if (!context) throw new Error("useInvestigation must be used inside InvestigationProvider.");
  return context;
}
