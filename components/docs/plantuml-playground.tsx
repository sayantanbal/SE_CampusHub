"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent, KeyboardEvent } from "react";
import { Download, Expand, RotateCcw, Save } from "lucide-react";
import { docsFileUrl, type DocsDiagram } from "@/lib/docs";

const CANVAS_WIDTH = 1280;
const NODE_WIDTH = 236;
const NODE_HEIGHT = 76;
const COLUMN_COUNT = 4;

type NodeKind =
  | "actor"
  | "usecase"
  | "entity"
  | "participant"
  | "database"
  | "component"
  | "node"
  | "cloud"
  | "class"
  | "object"
  | "queue"
  | "storage"
  | "activity"
  | "decision";

type DiagramNode = {
  id: string;
  label: string;
  kind: NodeKind;
  x: number;
  y: number;
};

type DiagramEdge = {
  from: string;
  to: string;
  label: string;
};

type DiagramGraph = {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  height: number;
};

type SavedDraft = {
  source: string;
  positions: Record<string, { x: number; y: number }>;
};

type Props = {
  diagrams: readonly DocsDiagram[];
};

export function PlantUmlPlayground({ diagrams }: Props) {
  const [diagramId, setDiagramId] = useState<string>(diagrams[0]?.id ?? "");
  const [variant, setVariant] = useState<"simplified" | "full">("simplified");
  const [source, setSource] = useState("");
  const [originalSource, setOriginalSource] = useState("");
  const [graph, setGraph] = useState<DiagramGraph | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const drag = useRef<{ id: string; x: number; y: number; nodeX: number; nodeY: number } | null>(null);
  const canvasRef = useRef<SVGSVGElement>(null);
  const presentationRef = useRef<HTMLElement>(null);

  const currentDiagram = diagrams.find((diagram) => diagram.id === diagramId) ?? diagrams[0];
  const pumlPath = currentDiagram?.[variant].puml;
  const draftKey = `campushub-docs-playground:${diagramId}:${variant}`;
  const busy = loadedKey !== draftKey;

  useEffect(() => {
    if (!pumlPath) return;
    const controller = new AbortController();

    async function loadSource() {
      try {
        const response = await fetch(docsFileUrl(pumlPath), {
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Could not load PlantUML source (${response.status}).`);

        const fetchedSource = await response.text();
        let nextSource = fetchedSource;
        let savedPositions: SavedDraft["positions"] = {};
        setError("");
        setMessage("");
        let saved: string | null = null;
        try {
          saved = localStorage.getItem(draftKey);
        } catch {
          setError("Browser storage is unavailable. You can still edit and present this diagram.");
        }
        if (saved) {
          try {
            const draft: unknown = JSON.parse(saved);
            if (isSavedDraft(draft)) {
              nextSource = draft.source;
              savedPositions = draft.positions;
            } else {
              setError("The saved browser draft is invalid. Reset it to load the repository version.");
            }
          } catch {
            setError("The saved browser draft could not be read. Reset the draft to use the repository version.");
          }
        }

        const nextGraph = parsePlantUml(nextSource);
        setSource(nextSource);
        setOriginalSource(fetchedSource);
        setGraph(restorePositions(nextGraph, savedPositions));
      } catch (loadError) {
        if (controller.signal.aborted) return;
        setError(loadError instanceof Error ? loadError.message : "Could not load this diagram.");
        setGraph(null);
      } finally {
        if (!controller.signal.aborted) setLoadedKey(draftKey);
      }
    }

    void loadSource();
    return () => controller.abort();
  }, [draftKey, pumlPath]);

  function onPointerDown(event: PointerEvent<SVGGElement>, node: DiagramNode) {
    event.preventDefault();
    drag.current = {
      id: node.id,
      x: event.clientX,
      y: event.clientY,
      nodeX: node.x,
      nodeY: node.y,
    };
    canvasRef.current?.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const active = drag.current;
    const svg = canvasRef.current;
    if (!active || !svg || !graph) return;

    const bounds = svg.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / bounds.width;
    const scaleY = graph.height / bounds.height;
    const x = active.nodeX + (event.clientX - active.x) * scaleX;
    const y = active.nodeY + (event.clientY - active.y) * scaleY;
    setGraph((current) =>
      current
        ? {
            ...current,
            nodes: current.nodes.map((node) =>
              node.id === active.id
                ? {
                    ...node,
                    x: Math.max(0, Math.min(CANVAS_WIDTH - NODE_WIDTH, x)),
                    y: Math.max(0, Math.min(current.height - NODE_HEIGHT, y)),
                  }
                : node,
            ),
          }
        : current,
    );
  }

  function moveWithKeyboard(event: KeyboardEvent<SVGGElement>, node: DiagramNode) {
    const deltas: Record<string, { x: number; y: number }> = {
      ArrowDown: { x: 0, y: 20 },
      ArrowLeft: { x: -20, y: 0 },
      ArrowRight: { x: 20, y: 0 },
      ArrowUp: { x: 0, y: -20 },
    };
    const delta = deltas[event.key];
    if (!delta) return;
    event.preventDefault();
    setGraph((current) =>
      current
        ? {
            ...current,
            nodes: current.nodes.map((item) =>
              item.id === node.id
                ? {
                    ...item,
                    x: Math.max(0, Math.min(CANVAS_WIDTH - NODE_WIDTH, item.x + delta.x)),
                    y: Math.max(0, Math.min(current.height - NODE_HEIGHT, item.y + delta.y)),
                  }
                : item,
            ),
          }
        : current,
    );
  }

  function saveDraft() {
    if (!graph) return;
    const positions = Object.fromEntries(graph.nodes.map(({ id, x, y }) => [id, { x, y }]));
    try {
      localStorage.setItem(draftKey, JSON.stringify({ source, positions } satisfies SavedDraft));
      setError("");
      setMessage("PlantUML source and canvas positions saved in this browser.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this browser draft.");
    }
  }

  function resetDraft() {
    try {
      localStorage.removeItem(draftKey);
      setSource(originalSource);
      setGraph(parsePlantUml(originalSource));
      setError("");
      setMessage("Restored the repository source and default canvas layout.");
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Could not reset this draft.");
    }
  }

  function rebuildCanvas() {
    try {
      setGraph(parsePlantUml(source));
      setError("");
      setMessage("Canvas rebuilt from the current PlantUML source.");
    } catch (buildError) {
      setError(buildError instanceof Error ? buildError.message : "Could not build a canvas from this source.");
    }
  }

  function downloadSource() {
    const blob = new Blob([source], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${diagramId}-${variant}.puml`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function togglePresentation() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await presentationRef.current?.requestFullscreen();
      }
      setError("");
    } catch (presentationError) {
      setError(presentationError instanceof Error ? presentationError.message : "Could not enter presentation mode.");
    }
  }

  return (
    <div>
      <header className="mb-6">
        <p className="eyebrow mb-2 text-marigold-700">Admin presentation tool</p>
        <h1 className="text-3xl font-semibold sm:text-4xl">PlantUML playground</h1>
        <p className="mt-2 max-w-3xl text-muted">
          Select a project diagram, edit its PlantUML source, and arrange the parsed elements on a canvas. Drag with a
          mouse or touch; keyboard users can focus a node and move it with the arrow keys.
        </p>
      </header>

      <div className="mb-5 grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Diagram
          <select
            value={diagramId}
            onChange={(event) => setDiagramId(event.target.value)}
            className="mt-1.5 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal"
          >
            {diagrams.map((diagram) => (
              <option key={diagram.id} value={diagram.id}>
                {diagram.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Version
          <select
            value={variant}
            onChange={(event) => setVariant(event.target.value as "simplified" | "full")}
            className="mt-1.5 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal"
          >
            <option value="simplified">Simplified</option>
            <option value="full">Full diagram</option>
          </select>
        </label>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" onClick={saveDraft} disabled={!graph || busy} className={buttonClass}>
          <Save className="size-4" />
          Save in this browser
        </button>
        <button type="button" onClick={resetDraft} disabled={!originalSource || busy} className={buttonClass}>
          <RotateCcw className="size-4" />
          Reset
        </button>
        <button type="button" onClick={downloadSource} disabled={!source || busy} className={buttonClass}>
          <Download className="size-4" />
          Download PUML
        </button>
      </div>

      {(message || error) && (
        <p
          role={error ? "alert" : "status"}
          className={`mb-4 rounded-lg px-4 py-3 text-sm ${error ? "bg-brick-50 text-brick-700" : "bg-pine-50 text-pine-800"}`}
        >
          {error || message}
        </p>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
        <section
          ref={presentationRef}
          aria-labelledby="canvas-heading"
          className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="canvas-heading" className="text-xl font-semibold">
                Presentation canvas
              </h2>
              <p className="mt-1 text-xs text-muted">Canvas arrangement is a local presentation draft.</p>
            </div>
            <button type="button" onClick={togglePresentation} className={buttonClass}>
              <Expand className="size-4" />
              Present fullscreen
            </button>
          </div>
          {busy ? (
            <p className="rounded-xl bg-white p-8 text-center text-sm text-muted">Loading diagram source…</p>
          ) : graph ? (
            <svg
              ref={canvasRef}
              viewBox={`0 0 ${CANVAS_WIDTH} ${graph.height}`}
              width={CANVAS_WIDTH}
              height={graph.height}
              role="group"
              aria-label={`${currentDiagram?.title ?? "PlantUML"} ${variant} diagram canvas`}
              onPointerMove={onPointerMove}
              onPointerUp={() => {
                drag.current = null;
              }}
              onPointerCancel={() => {
                drag.current = null;
              }}
              className="h-auto w-full touch-none rounded-xl border border-line bg-white"
            >
              <defs>
                <marker id="diagram-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#66736c" />
                </marker>
              </defs>
              {graph.edges.map((edge, index) => {
                const from = graph.nodes.find((node) => node.id === edge.from);
                const to = graph.nodes.find((node) => node.id === edge.to);
                if (!from || !to) return null;
                const fromCenter = { x: from.x + NODE_WIDTH / 2, y: from.y + NODE_HEIGHT / 2 };
                const toCenter = { x: to.x + NODE_WIDTH / 2, y: to.y + NODE_HEIGHT / 2 };
                const dx = toCenter.x - fromCenter.x;
                const dy = toCenter.y - fromCenter.y;
                const offset = Math.min(
                  NODE_WIDTH / 2 / (Math.abs(dx) || Number.EPSILON),
                  NODE_HEIGHT / 2 / (Math.abs(dy) || Number.EPSILON),
                );
                const x1 = fromCenter.x + dx * offset;
                const y1 = fromCenter.y + dy * offset;
                const x2 = toCenter.x - dx * offset;
                const y2 = toCenter.y - dy * offset;
                return (
                  <g key={`${edge.from}-${edge.to}-${index}`}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#89958e" strokeWidth="2" markerEnd="url(#diagram-arrow)" />
                    {edge.label && (
                      <text
                        x={(x1 + x2) / 2}
                        y={(y1 + y2) / 2 - 5}
                        textAnchor="middle"
                        fill="#526158"
                        fontSize="12"
                        paintOrder="stroke"
                        stroke="white"
                        strokeWidth="4"
                      >
                        {edge.label.slice(0, 40)}
                      </text>
                    )}
                  </g>
                );
              })}
              {graph.nodes.map((node) => (
                <g
                  key={node.id}
                  transform={`translate(${node.x} ${node.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Move ${node.kind}: ${node.label}`}
                  onPointerDown={(event) => onPointerDown(event, node)}
                  onKeyDown={(event) => moveWithKeyboard(event, node)}
                  className="cursor-grab outline-none active:cursor-grabbing focus-visible:drop-shadow-[0_0_4px_#2c6347]"
                >
                  <rect
                    width={NODE_WIDTH}
                    height={NODE_HEIGHT}
                    rx={node.kind === "decision" ? "20" : "10"}
                    fill={node.kind === "decision" ? "#fff8e6" : "#f0f6f2"}
                    stroke={node.kind === "decision" ? "#d17706" : "#2c6347"}
                    strokeWidth="2"
                  />
                  <text x="14" y="21" fill="#66736c" fontSize="11" fontWeight="600">
                    {node.kind.toUpperCase()}
                  </text>
                  {wrapLabel(node.label).map((line, index) => (
                    <text key={index} x="14" y={43 + index * 17} fill="#1b2420" fontSize="14" fontWeight="600">
                      {line}
                    </text>
                  ))}
                </g>
              ))}
            </svg>
          ) : (
            <p className="rounded-xl bg-white p-8 text-center text-sm text-muted">
              No canvas is available for this source.
            </p>
          )}
        </section>

        <section aria-labelledby="source-heading" className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="source-heading" className="text-xl font-semibold">
                PlantUML source
              </h2>
              <p className="mt-1 text-xs text-muted">Source edits are saved locally; download to keep a separate file.</p>
            </div>
            <button type="button" onClick={rebuildCanvas} disabled={!source || busy} className={buttonClass}>
              Rebuild canvas
            </button>
          </div>
          <textarea
            value={source}
            onChange={(event) => setSource(event.target.value)}
            aria-label="PlantUML source editor"
            spellCheck={false}
            className="min-h-[34rem] w-full resize-y rounded-xl border border-line bg-white p-3 font-mono text-xs leading-5 text-ink focus-visible:outline-2 focus-visible:outline-pine-600"
          />
          <p className="mt-3 text-xs leading-5 text-muted">
            The canvas reads common PlantUML declarations and relationships. PlantUML controls its own rendered layout,
            so dragging elements changes this browser’s presentation arrangement, not the source file’s layout.
          </p>
        </section>
      </div>
    </div>
  );
}

const buttonClass =
  "inline-flex items-center gap-2 rounded-lg border border-pine-700 px-3 py-2 text-sm font-semibold text-pine-800 hover:bg-pine-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine-600";

function parsePlantUml(source: string): DiagramGraph {
  const nodes: DiagramNode[] = [];
  const edges: DiagramEdge[] = [];
  const knownIds = new Set<string>();
  const flowNodes: Array<{ id: string; label: string; kind: NodeKind }> = [];
  const declarationPattern =
    /^\s*(actor|usecase|entity|participant|database|component|node|cloud|class|object|queue|storage)\s+(?:"([^"]+)"|([\w.-]+))(?:\s+as\s+([\w.-]+))?/i;
  const relationshipPattern = /^\s*([\w.-]+)\s+([<|.o*{}=>-]+)\s+([\w.-]+)(?:\s*:\s*(.*))?\s*$/;

  for (const line of source.split(/\r?\n/)) {
    const declaration = line.match(declarationPattern);
    if (declaration) {
      const kind = declaration[1].toLowerCase() as NodeKind;
      const label = (declaration[2] ?? declaration[3] ?? "Diagram element").replace(/\\n/g, " ");
      const id = declaration[4] ?? declaration[3] ?? label;
      if (!knownIds.has(id)) {
        knownIds.add(id);
        nodes.push({ id, label, kind, x: 0, y: 0 });
      }
      continue;
    }

    const relation = line.match(relationshipPattern);
    if (relation) {
      edges.push({ from: relation[1], to: relation[3], label: relation[4]?.trim() ?? "" });
      continue;
    }

    const activity = line.match(/^\s*:\s*(.+?);/);
    const decision = line.match(/^\s*if\s*\((.+?)\)\s*then\b/i);
    if (activity || decision) {
      const index = flowNodes.length + 1;
      flowNodes.push({
        id: `flow-${index}`,
        label: (activity?.[1] ?? decision?.[1] ?? "").replace(/\\n/g, " "),
        kind: activity ? "activity" : "decision",
      });
    }
  }

  if (nodes.length === 0) {
    flowNodes.forEach((node) => nodes.push({ ...node, x: 0, y: 0 }));
    for (let index = 1; index < flowNodes.length; index += 1) {
      edges.push({ from: flowNodes[index - 1].id, to: flowNodes[index].id, label: "" });
    }
  }

  if (nodes.length === 0) throw new Error("This PlantUML source has no supported diagram elements.");

  const nodeIds = new Set(nodes.map((node) => node.id));
  const validEdges = edges.filter((edge) => nodeIds.has(edge.from) && nodeIds.has(edge.to));
  const rows = Math.ceil(nodes.length / COLUMN_COUNT);
  const height = Math.max(260, rows * 132 + 72);
  nodes.forEach((node, index) => {
    node.x = 28 + (index % COLUMN_COUNT) * 310;
    node.y = 28 + Math.floor(index / COLUMN_COUNT) * 132;
  });

  return { nodes, edges: validEdges, height };
}

function restorePositions(graph: DiagramGraph, positions: SavedDraft["positions"]): DiagramGraph {
  return {
    ...graph,
    nodes: graph.nodes.map((node) => {
      const saved = positions[node.id];
      if (!saved || !Number.isFinite(saved.x) || !Number.isFinite(saved.y)) return node;
      return {
        ...node,
        x: Math.max(0, Math.min(CANVAS_WIDTH - NODE_WIDTH, saved.x)),
        y: Math.max(0, Math.min(graph.height - NODE_HEIGHT, saved.y)),
      };
    }),
  };
}

function isSavedDraft(value: unknown): value is SavedDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Partial<SavedDraft>;
  return typeof draft.source === "string" && Boolean(draft.positions) && typeof draft.positions === "object";
}

function wrapLabel(label: string) {
  const words = label.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > 27 && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 2);
}
