import Storage from 'expo-sqlite/kv-store';

export const kv = {
  all: (): [string, string][] => Storage.getAllKeysSync().map((k) => [k, Storage.getItemSync(k) ?? '']),
  set: (key: string, value: string) => Storage.setItemSync(key, value),
  remove: (key: string) => void Storage.removeItemSync(key),
  clear: () => void Storage.clearSync(),
};
