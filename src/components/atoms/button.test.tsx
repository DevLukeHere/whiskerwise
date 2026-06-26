import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';

import { Button } from './button';

describe('Button', () => {
  it('renders its title', () => {
    render(<Button title="Sign in" />);
    expect(screen.getByText('Sign in')).toBeTruthy();
  });

  it('shows a spinner instead of the title while loading', () => {
    render(<Button title="Sign in" loading />);
    expect(screen.queryByText('Sign in')).toBeNull();
  });

  it('calls onPress when tapped', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    render(<Button title="Tap me" onPress={onPress} />);
    await user.press(screen.getByText('Tap me'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress while disabled', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    render(<Button title="Nope" disabled onPress={onPress} />);
    await user.press(screen.getByText('Nope'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
