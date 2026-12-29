import { View } from 'react-native';

import type { Face } from '../../notifications';
import { Button } from '../actions/button';
import { RabbitFace } from '../art/rabbit';
import { Card } from '../layout/list';
import { Appear } from '../motion/entering';
import { Text } from '../text/text';

type Action = { label: string; onPress: () => void; secondary?: boolean; disabled?: boolean };

type Props = {
  face: Face;
  title: string;
  detail: string;
  /** Side by side, with the main one at the end. */
  actions?: Action[];
};

/** Something that the rabbit says on the first screen, and what can be answered. */
export function RabbitCard({ face, title, detail, actions = [] }: Props) {
  return (
    <Appear>
      <Card>
        <View className="gap-4">
          <View className="flex-row items-center gap-3">
            <RabbitFace face={face} />
            <View className="flex-1">
              <Text variant="strong">{title}</Text>
              <Text variant="small" color="textSecondary">
                {detail}
              </Text>
            </View>
          </View>
          {actions.length > 0 && (
            <View className="flex-row gap-3">
              {actions.map(({ secondary = false, ...action }) => (
                <View key={action.label} className="flex-1">
                  <Button {...action} variant={secondary ? 'secondary' : 'primary'} />
                </View>
              ))}
            </View>
          )}
        </View>
      </Card>
    </Appear>
  );
}
