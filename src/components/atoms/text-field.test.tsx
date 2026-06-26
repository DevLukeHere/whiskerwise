import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { TextField } from './text-field';

describe('TextField', () => {
  it('renders with its placeholder', () => {
    render(<TextField placeholder="Email" />);
    expect(screen.getByPlaceholderText('Email')).toBeTruthy();
  });

  it('calls onChangeText when the value changes', () => {
    const onChangeText = jest.fn();
    render(<TextField placeholder="Email" onChangeText={onChangeText} />);
    fireEvent.changeText(screen.getByPlaceholderText('Email'), 'hi@example.com');
    expect(onChangeText).toHaveBeenCalledWith('hi@example.com');
  });
});
