import type { ConfirmPrompt } from "../agent-intent/confirm-prompt";

/** Prompt for `_setTestConfirmPrompt`: a person who answers `answer` (or throws an error) to every question asked. */
export class FakeConfirmPrompt implements ConfirmPrompt {
  readonly questions: string[] = [];

  constructor(public answer: boolean | Error) {}

  readonly canAsk = () => true;

  readonly ask = (question: string) => {
    this.questions.push(question);
    if (this.answer instanceof Error) return Promise.reject(this.answer);
    return Promise.resolve(this.answer);
  };
}
