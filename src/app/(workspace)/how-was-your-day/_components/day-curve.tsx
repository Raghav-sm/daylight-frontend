'use client';

import { useRef, useState } from 'react';
import { CloudMoon, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { clamp } from '@/lib/date-time';
import type { CurvePoint, MomentKind, MomentMarker, ReflectionDocument } from '@/features/reflections/types';

const WIDTH = 800;
const HEIGHT = 440;
const LEFT = 102;
const RIGHT = 785;
const TOP = 34;
const BOTTOM = 350;

function pointToSvg(point: CurvePoint) {
  return { x: LEFT + point.x * (RIGHT - LEFT), y: TOP + point.y * (BOTTOM - TOP) };
}

function makePath(points: CurvePoint[]) {
  if (!points.length) return '';
  const mapped = points.map(pointToSvg);
  if (mapped.length === 1) return `M ${mapped[0].x} ${mapped[0].y} l 1 0`;
  let path = `M ${mapped[0].x} ${mapped[0].y}`;
  for (let index = 1; index < mapped.length; index += 1) {
    const current = mapped[index];
    const next = mapped[index + 1];
    if (!next) {
      path += ` L ${current.x} ${current.y}`;
    } else {
      const middle = { x: (current.x + next.x) / 2, y: (current.y + next.y) / 2 };
      path += ` Q ${current.x} ${current.y} ${middle.x} ${middle.y}`;
    }
  }
  return path;
}

function interpolateY(points: CurvePoint[], x: number) {
  if (!points.length) return 0.5;
  if (x <= points[0].x) return points[0].y;
  for (let index = 1; index < points.length; index += 1) {
    if (x <= points[index].x) {
      const left = points[index - 1];
      const right = points[index];
      const span = right.x - left.x;
      return span === 0 ? right.y : left.y + ((x - left.x) / span) * (right.y - left.y);
    }
  }
  return points[points.length - 1].y;
}

function pathPosition(event: React.PointerEvent<SVGSVGElement>): CurvePoint {
  const rect = event.currentTarget.getBoundingClientRect();
  const viewX = ((event.clientX - rect.left) / rect.width) * WIDTH;
  const viewY = ((event.clientY - rect.top) / rect.height) * HEIGHT;
  return { x: clamp((viewX - LEFT) / (RIGHT - LEFT), 0, 1), y: clamp((viewY - TOP) / (BOTTOM - TOP), 0, 1) };
}

export function DayCurve({ value, onChange, readOnly = false }: {
  value: ReflectionDocument;
  onChange: (value: ReflectionDocument) => void;
  readOnly?: boolean;
}) {
  const [placing, setPlacing] = useState<MomentKind | null>(null);
  const [editing, setEditing] = useState<MomentKind | null>(null);
  const drawing = useRef(false);
  const activePlacing = readOnly ? null : placing;
  const path = makePath(value.curve);
  const editingMarker = value.markers.find((marker) => marker.kind === editing);

  function plotPointerDown(event: React.PointerEvent<SVGSVGElement>) {
    if (readOnly) return;
    if (activePlacing) {
      event.preventDefault();
      const { x } = pathPosition(event);
      if (!value.curve.length) return;
      const position = clamp(x, value.curve[0].x, value.curve[value.curve.length - 1].x);
      const marker: MomentMarker = { kind: activePlacing, x: position, note: value.markers.find((item) => item.kind === activePlacing)?.note ?? '' };
      onChange({ ...value, markers: [...value.markers.filter((item) => item.kind !== activePlacing), marker] });
      setEditing(activePlacing);
      setPlacing(null);
      return;
    }
    if (value.curve.length) return;
    drawing.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pathPosition(event);
    onChange({ ...value, curve: [point] });
  }

  function plotPointerMove(event: React.PointerEvent<SVGSVGElement>) {
    if (readOnly || !drawing.current) return;
    if (value.curve.length >= 512) return;
    const point = pathPosition(event);
    const last = value.curve[value.curve.length - 1];
    if (last && (point.x < last.x || Math.hypot(point.x - last.x, point.y - last.y) < 0.009)) return;
    onChange({ ...value, curve: [...value.curve, point] });
  }

  function stopDrawing() {
    drawing.current = false;
  }

  function changeMarkerNote(note: string) {
    if (readOnly || !editingMarker) return;
    onChange({ ...value, markers: value.markers.map((marker) => marker.kind === editingMarker.kind ? { ...marker, note } : marker) });
  }

  function removeMarker(kind: MomentKind) {
    if (readOnly) return;
    onChange({ ...value, markers: value.markers.filter((marker) => marker.kind !== kind) });
    setEditing(null);
  }

  return (
    <Card aria-labelledby="day-shape-title">
      <CardHeader>
        <CardTitle id="day-shape-title">Draw the shape of your day</CardTitle>
        <CardDescription>
          {readOnly
            ? 'Your energy from morning to evening, with any Flare or Shadow moments.'
            : 'Trace your energy from morning to evening, then mark a Flare or Shadow.'}
        </CardDescription>
        {!readOnly && (
          <CardAction>
            <Button type="button" variant="outline" size="sm" onClick={() => { onChange({ ...value, curve: [], markers: [] }); setEditing(null); setPlacing(null); }}>
              Clear line
            </Button>
          </CardAction>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant={activePlacing === 'flare' ? 'secondary' : 'outline'} size="sm" disabled={!value.curve.length} onClick={() => setPlacing((current) => current === 'flare' ? null : 'flare')}>
              <Sparkles className="size-3.5 text-amber-600" />
              Mark a Flare
            </Button>
            <Button type="button" variant={activePlacing === 'shadow' ? 'secondary' : 'outline'} size="sm" disabled={!value.curve.length} onClick={() => setPlacing((current) => current === 'shadow' ? null : 'shadow')}>
              <CloudMoon className="size-3.5 text-slate-500" />
              Mark a Shadow
            </Button>
            {activePlacing && <span className="text-xs text-muted-foreground">Click a point on the line to place the {activePlacing === 'flare' ? 'Flare' : 'Shadow'}.</span>}
          </div>
        )}

        <div className="rounded-lg border border-border bg-muted/20 p-4">
          <div className="relative">
            <svg
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
              className={`h-auto w-full touch-none overflow-visible ${!readOnly && (activePlacing || !value.curve.length) ? 'cursor-crosshair' : 'cursor-default'}`}
              role="img"
              aria-label={readOnly ? 'Saved energy curve from morning to evening.' : 'Draw a line from morning to evening. High is at the top and Low is at the bottom.'}
              onPointerDown={plotPointerDown}
              onPointerMove={plotPointerMove}
              onPointerUp={stopDrawing}
              onPointerCancel={stopDrawing}
            >
              <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} fill="transparent" />
              {[0, 0.5, 1].map((y) => <line key={`h${y}`} x1={LEFT} x2={RIGHT} y1={TOP + y * (BOTTOM - TOP)} y2={TOP + y * (BOTTOM - TOP)} stroke="currentColor" strokeOpacity="0.14" strokeDasharray="3 6" />)}
              {[0, 0.2, 0.4, 0.6, 0.8, 1].map((x) => <line key={`v${x}`} x1={LEFT + x * (RIGHT - LEFT)} x2={LEFT + x * (RIGHT - LEFT)} y1={TOP} y2={BOTTOM} stroke="currentColor" strokeOpacity="0.12" strokeDasharray="3 6" />)}
              <line x1={LEFT} x2={LEFT} y1={TOP} y2={BOTTOM} stroke="currentColor" strokeOpacity="0.28" />
              <text x="12" y={TOP + 8} className="fill-foreground text-[22px]">High</text>
              <text x="12" y={TOP + (BOTTOM - TOP) / 2 + 8} className="fill-muted-foreground text-[20px]">Okay</text>
              <text x="12" y={BOTTOM + 8} className="fill-foreground text-[22px]">Low</text>
              <text x={LEFT + 4} y="399" className="fill-muted-foreground text-[20px]">Morning</text>
              <text x={LEFT + (RIGHT - LEFT) / 2 - 42} y="399" className="fill-muted-foreground text-[20px]">Afternoon</text>
              <text x={RIGHT - 58} y="399" className="fill-muted-foreground text-[20px]">Evening</text>
              {path && <path d={path} fill="none" stroke="var(--ring)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />}
              {!path && (
                <text x={(LEFT + RIGHT) / 2} y={(TOP + BOTTOM) / 2} textAnchor="middle" className="fill-muted-foreground text-[17px]" pointerEvents="none">
                  {readOnly ? 'No curve drawn for this day' : activePlacing ? 'Draw your line before placing a marker' : 'Click and draw across the graph'}
                </text>
              )}
              {value.markers.map((marker) => {
                const location = pointToSvg({ x: marker.x, y: interpolateY(value.curve, marker.x) });
                const title = `${marker.kind === 'flare' ? 'Flare' : 'Shadow'}${marker.note ? `: ${marker.note}` : ''}`;
                return (
                  <g key={marker.kind} transform={`translate(${location.x} ${location.y})`}>
                    <circle r="18" fill="var(--card)" stroke={marker.kind === 'flare' ? 'var(--ring)' : 'var(--muted-foreground)'} strokeWidth="2" />
                    {marker.kind === 'flare'
                      ? <path d="M0 -11 L2.8 -3.5 L11 -3 L4.5 2 L6.5 10 L0 5.5 L-6.5 10 L-4.5 2 L-11 -3 L-2.8 -3.5 Z" fill="var(--ring)" />
                      : <path d="M-9 5 A8 8 0 1 1 5 -9 A7 7 0 0 0 9 4 A8 8 0 0 1 -9 5 Z" fill="var(--muted-foreground)" />}
                    <title>{title}</title>
                  </g>
                );
              })}
              <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} fill="transparent" pointerEvents="all" />
            </svg>
            {value.markers.map((marker) => {
              const y = interpolateY(value.curve, marker.x);
              const left = `${LEFT / WIDTH * 100 + marker.x * (RIGHT - LEFT) / WIDTH * 100}%`;
              const top = `${(TOP + y * (BOTTOM - TOP)) / HEIGHT * 100}%`;
              return (
                <button
                  key={marker.kind}
                  type="button"
                  title={`${marker.kind === 'flare' ? 'Flare' : 'Shadow'}${marker.note ? `: ${marker.note}` : ''}`}
                  aria-label={readOnly ? `View ${marker.kind} note` : `Edit ${marker.kind} note`}
                  onClick={() => setEditing(marker.kind)}
                  className="absolute z-10 size-8 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 focus-visible:opacity-100"
                  style={{ left, top }}
                />
              );
            })}
          </div>
        </div>

        {editingMarker && (
          <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
            <div className="flex items-center justify-between gap-2">
              {readOnly ? (
                <p className="text-sm font-medium">
                  {editingMarker.kind === 'flare' ? 'Flare' : 'Shadow'} · What happened?
                </p>
              ) : (
                <label htmlFor="day-marker-note" className="text-sm font-medium">
                  {editingMarker.kind === 'flare' ? 'Flare' : 'Shadow'} · What happened?
                </label>
              )}
              <Button type="button" variant="ghost" size="icon-sm" aria-label={readOnly ? 'Close note' : 'Close note editor'} onClick={() => setEditing(null)}>
                <X />
              </Button>
            </div>
            {readOnly ? (
              <p className="whitespace-pre-wrap rounded-lg border border-border bg-card px-3 py-2.5 text-sm leading-relaxed">
                {editingMarker.note || <span className="text-muted-foreground">No note added for this moment.</span>}
              </p>
            ) : (
              <>
                <Textarea
                  id="day-marker-note"
                  value={editingMarker.note}
                  onChange={(event) => changeMarkerNote(event.target.value)}
                  placeholder="Add a short note about this moment…"
                  maxLength={280}
                  className="min-h-20 bg-card px-3 py-2.5 text-sm leading-relaxed"
                />
                <div className="flex justify-end">
                  <Button type="button" variant="ghost" size="sm" onClick={() => removeMarker(editingMarker.kind)}>
                    Remove marker
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {readOnly ? (
          value.markers.length > 0 && (
            <p className="text-xs text-muted-foreground">Click a marker on the line to read its note.</p>
          )
        ) : (
          <p className="text-xs text-muted-foreground">Click a marker on the line to edit its note. Changes save when you click Save.</p>
        )}
      </CardContent>
    </Card>
  );
}
