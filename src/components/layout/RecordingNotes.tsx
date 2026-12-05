import { Crosshair } from 'lucide-react';
import { ChemicalEquation } from '../common/ChemicalEquation';
import type { getRecordingNotes } from '../../utils/recordingNotes';
import type { TeachingStep } from '../../utils/teachingSteps';
import type { ComputedMeasurement } from '../../utils/interpolation';

export function RecordingNotes({ notes, step, stepIndex, totalSteps, isPlaying, schematic, measurements, savedView }: {
  notes: ReturnType<typeof getRecordingNotes>;
  step?: TeachingStep;
  stepIndex: number;
  totalSteps: number;
  isPlaying: boolean;
  schematic?: boolean;
  measurements: ComputedMeasurement[];
  savedView?: { side: 'A' | 'B'; title: string; cue: string };
}) {
  const activity = notes.activity;
  return (
    <aside className="lab-recording-notes" aria-label="录演提示">
      <section className="recording-equation" aria-label="当前反应式">
        <ChemicalEquation equation={notes.equation} />
        {notes.condition && <p className="recording-condition">{notes.condition}</p>}
      </section>
      {(step || savedView) && <section className="recording-observation" aria-live={isPlaying ? 'off' : 'polite'} aria-atomic="true">
        <div className="recording-step-label">
          <span><Crosshair size={16} aria-hidden="true" />观察提示</span>
          <span>{savedView ? savedView.side + ' 画面' : '第 ' + (stepIndex + 1) + ' / ' + totalSteps + ' 步'}</span>
        </div>
        <h2>{savedView?.title ?? step?.title}</h2>
        <p>{savedView?.cue ?? notes.cue}</p>
      </section>}
      {measurements.length > 0 && <dl className="recording-measurements" aria-label="当前测量">
        {measurements.map(({ key, label, valueText }) => (
          <div key={key}><dt>{label}</dt><dd>{valueText}</dd></div>
        ))}
      </dl>}
      {activity && (activity.title !== step?.title || activity.description !== step?.cue) && (
        <section className="recording-activity" aria-label="教案活动">
          <h3>教案活动 · {activity.title}</h3><p>{activity.description}</p>
        </section>
      )}
      {(schematic || notes.review) && <p className="recording-review">{notes.review ?? '3D 展示两端结构与键连变化。'}</p>}
    </aside>
  );
}
