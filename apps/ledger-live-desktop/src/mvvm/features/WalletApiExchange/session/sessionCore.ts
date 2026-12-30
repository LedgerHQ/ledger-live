export type SessionBindings = {
  start: { continuesOnDevice: boolean; onCancel: (error: Error) => void };
  confirm: { onCancel: (error: Error) => void };
  initialization: unknown;
  signed: unknown;
  details: { error: Error };
};

export type SessionPhase<B extends SessionBindings> =
  | { step: "start"; request: B["start"] }
  | { step: "awaiting-complete" }
  | { step: "confirm"; request: B["confirm"] }
  | { step: "broadcast"; request: B["confirm"]; signedOperation: B["signed"] }
  | { step: "refused"; request: B["confirm"]; error: Error }
  | { step: "error"; details: B["details"]; deviceDisconnected?: boolean };

export type JobPhase<B extends SessionBindings> = Extract<
  SessionPhase<B>,
  { step: "start" | "confirm" | "error" }
>;

export type SessionSnapshot<B extends SessionBindings> = Readonly<{
  id: number;
  initializationInput: B["initialization"];
  phase: SessionPhase<B>;
  jobPhase: JobPhase<B>;
}>;

type Broadcast<B extends SessionBindings> = Extract<SessionPhase<B>, { step: "broadcast" }>;

let nextExecutorId = 0;

export class SessionCore<B extends SessionBindings> {
  private current: SessionSnapshot<B> | null = null;
  private readonly listeners = new Set<() => void>();
  private readonly submitted = new WeakSet<Broadcast<B>>();
  private readonly settled = new WeakSet<Broadcast<B>>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.current;

  private update(snapshot: SessionSnapshot<B> | null) {
    this.current = snapshot;
    for (const listener of this.listeners) listener();
  }

  open(jobPhase: JobPhase<B>, initializationInput: B["initialization"]) {
    const id =
      this.current?.phase.step === "awaiting-complete" ? this.current.id : ++nextExecutorId;
    this.update({ id, initializationInput, phase: jobPhase, jobPhase });
  }

  transition(phase: SessionPhase<B>) {
    if (!this.current) return;
    const jobPhase =
      phase.step === "start" || phase.step === "confirm" || phase.step === "error"
        ? phase
        : this.current.jobPhase;
    this.update({ ...this.current, phase, jobPhase });
  }

  startBroadcast(phase: Broadcast<B>): boolean {
    if (this.current?.phase !== phase || this.submitted.has(phase)) return false;
    this.submitted.add(phase);
    return true;
  }

  settleBroadcast(phase: Broadcast<B>): boolean {
    if (!this.submitted.has(phase) || this.settled.has(phase)) return false;
    this.settled.add(phase);
    return true;
  }

  close(error?: Error) {
    const phase = this.current?.phase;
    if (!phase) return;
    this.update(null);
    if (!error || !("request" in phase)) return;
    if (phase.step === "broadcast" && this.submitted.has(phase)) return;
    phase.request.onCancel(phase.step === "refused" ? phase.error : error);
  }
}
