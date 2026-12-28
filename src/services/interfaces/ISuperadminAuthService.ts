export interface SuperadminSession {
  id: string;
  name: string;
  email: string;
}

export interface ISuperadminAuthService {
  /** null si les identifiants sont faux ; échoue avec un message pour tout autre refus. */
  login(email: string, password: string): Promise<SuperadminSession | null>;
  getToken(): string | null;
  logout(): void;
}
