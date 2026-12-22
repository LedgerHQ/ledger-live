let abandoned = false;

/** A request given up on (its library can't abort it) would otherwise hold the process open. */
export function markAbandonedRequest(): void {
  abandoned = true;
}

export function hasAbandonedRequests(): boolean {
  return abandoned;
}
