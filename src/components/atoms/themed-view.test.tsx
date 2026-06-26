import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ThemedView } from './themed-view';

describe('ThemedView', () => {
  it('renders its children', () => {
    render(
      <ThemedView>
        <Text>inside</Text>
      </ThemedView>,
    );
    expect(screen.getByText('inside')).toBeTruthy();
  });
});
