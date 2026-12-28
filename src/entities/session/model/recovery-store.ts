import { create } from 'zustand';

type State = {
  /** The code is on its way. The app waits for it instead of opening. */
  waiting: boolean;
  /** The code to show once, until the user says they kept it. */
  code: string | null;
};

const nothing: State = { waiting: false, code: null };

/** Only in memory: the code is never saved in the device. */
export const useRecoveryStore = create<State>(() => nothing);

export const waitForCode = () => useRecoveryStore.setState({ waiting: true, code: null });
export const showCode = (code: string) => useRecoveryStore.setState({ waiting: false, code });
export const forgetCode = () => useRecoveryStore.setState(nothing);
