/** Le sole API di Chrome usate dal pannello. */
declare namespace chrome {
  type Tab = { id?: number; url?: string; title?: string };
  type Event<A extends unknown[]> = {
    addListener(listener: (...args: A) => void): void;
    removeListener(listener: (...args: A) => void): void;
  };
  const tabs: {
    query(filter: { active: boolean; currentWindow: boolean }): Promise<Tab[]>;
    create(options: { url: string }): Promise<Tab>;
    update(tabId: number, options: { url: string }): Promise<Tab>;
    sendMessage(tabId: number, message: unknown): Promise<unknown>;
    onActivated: Event<[]>;
    onUpdated: Event<[]>;
  };
  const windows: { getCurrent(): Promise<{ id?: number }> };
  const storage: {
    session: {
      get(key: string): Promise<Record<string, unknown>>;
      remove(key: string): Promise<void>;
      onChanged: Event<[]>;
    };
    local: { get(key: string): Promise<Record<string, unknown>>; onChanged: Event<[]> };
  };
}
