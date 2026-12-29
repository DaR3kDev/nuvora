/** The rabbit of the landscapes, by how it feels. Android shows it next to each notice. */
export const faces = {
  hello: require('@/assets/images/rabbit/hello.png') as number,
  waiting: require('@/assets/images/rabbit/waiting.png') as number,
  asleep: require('@/assets/images/rabbit/asleep.png') as number,
  party: require('@/assets/images/rabbit/party.png') as number,
};
export type Face = keyof typeof faces;
