import type { Request } from 'express';

/** Shape returned by JwtStrategy.validate and attached to the request. */
export type RequestUser = { id: string; email: string; displayName: string };

export type AuthenticatedRequest = Request & { user: RequestUser };
