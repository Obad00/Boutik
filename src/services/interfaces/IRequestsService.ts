export interface IRequestsService {
  /**
   * Abandonne une opération jamais confirmée. true : elle ne pourra plus être enregistrée,
   * même si elle est encore en route. false : elle l'est déjà.
   */
  release(request_id: string): Promise<boolean>;
}
