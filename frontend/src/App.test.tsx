import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from './App';
import { SettingsCard } from './components/SettingsCard';
import { CreateModal } from './components/CreateModal';
import { Pagination } from './components/Pagination';
import { JsonEditor } from './components/JsonEditor';

const mockSettings = {
  uid: 'test-uid-123',
  data: { theme: 'dark', fontSize: 14 },
  created_at: '2026-01-17 21:32:12',
  updated_at: '2026-01-17 21:32:12',
};

const mockPaginatedResponse = {
  items: [mockSettings],
  total: 1,
  page: 1,
  page_size: 10,
  total_pages: 1,
};

global.fetch = vi.fn();

function createFetchResponse(data: unknown) {
  return { ok: true, json: () => Promise.resolve(data) };
}

beforeEach(() => {
  vi.clearAllMocks();
});


describe('JsonEditor', () => {
  it('renders with initial value', () => {
    const onChange = vi.fn();
    render(<JsonEditor value={{ key: 'value' }} onChange={onChange} />);
    expect(screen.getByRole('textbox')).toHaveValue('{\n  "key": "value"\n}');
  });

  it('validates JSON and calls onChange', () => {
    const onChange = vi.fn();
    render(<JsonEditor value={{}} onChange={onChange} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '{"valid": true}' } });
    expect(onChange).toHaveBeenCalledWith({ valid: true }, true);
  });

  it('shows error for invalid JSON', () => {
    const onChange = vi.fn();
    render(<JsonEditor value={{}} onChange={onChange} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'invalid' } });
    expect(screen.getByText('Invalid JSON')).toBeInTheDocument();
    expect(onChange).toHaveBeenCalledWith(null, false);
  });
});


describe('Pagination', () => {
  it('hides when only one page', () => {
    const { container } = render(
      <Pagination page={1} totalPages={1} onPageChange={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('navigates between pages', () => {
    const onPageChange = vi.fn();
    render(<Pagination page={2} totalPages={3} onPageChange={onPageChange} />);
    
    fireEvent.click(screen.getByText('Previous'));
    expect(onPageChange).toHaveBeenCalledWith(1);
    
    fireEvent.click(screen.getByText('Next'));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('disables buttons at boundaries', () => {
    const onPageChange = vi.fn();
    const { rerender } = render(
      <Pagination page={1} totalPages={3} onPageChange={onPageChange} />
    );
    expect(screen.getByText('Previous')).toBeDisabled();
    
    rerender(<Pagination page={3} totalPages={3} onPageChange={onPageChange} />);
    expect(screen.getByText('Next')).toBeDisabled();
  });
});


describe('SettingsCard', () => {
  it('displays settings data and uid', () => {
    render(
      <SettingsCard settings={mockSettings} onUpdate={vi.fn()} onDelete={vi.fn()} />
    );
    expect(screen.getByText('test-uid-123')).toBeInTheDocument();
    expect(screen.getByText(/"theme": "dark"/)).toBeInTheDocument();
  });

  it('enters and exits edit mode', () => {
    render(
      <SettingsCard settings={mockSettings} onUpdate={vi.fn()} onDelete={vi.fn()} />
    );
    fireEvent.click(screen.getByText('Edit'));
    expect(screen.getByText('Save')).toBeInTheDocument();
    
    fireEvent.click(screen.getByText('Cancel'));
    expect(screen.getByText('Edit')).toBeInTheDocument();
  });

  it('calls onUpdate when saving', async () => {
    const onUpdate = vi.fn().mockResolvedValue(undefined);
    render(
      <SettingsCard settings={mockSettings} onUpdate={onUpdate} onDelete={vi.fn()} />
    );
    fireEvent.click(screen.getByText('Edit'));
    fireEvent.click(screen.getByText('Save'));
    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith('test-uid-123', mockSettings.data);
    });
  });

  it('calls onDelete when deleting', async () => {
    const onDelete = vi.fn().mockResolvedValue(undefined);
    render(
      <SettingsCard settings={mockSettings} onUpdate={vi.fn()} onDelete={onDelete} />
    );
    fireEvent.click(screen.getByText('Delete'));
    await waitFor(() => {
      expect(onDelete).toHaveBeenCalledWith('test-uid-123');
    });
  });
});


describe('CreateModal', () => {
  it('renders only when open', () => {
    const { container, rerender } = render(
      <CreateModal isOpen={false} onClose={vi.fn()} onCreate={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
    
    rerender(<CreateModal isOpen={true} onClose={vi.fn()} onCreate={vi.fn()} />);
    expect(screen.getByText('Create New Settings')).toBeInTheDocument();
  });

  it('calls onCreate with valid JSON', async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);
    render(<CreateModal isOpen={true} onClose={vi.fn()} onCreate={onCreate} />);
    
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '{"test": 1}' } });
    fireEvent.click(screen.getByText('Create'));
    
    await waitFor(() => {
      expect(onCreate).toHaveBeenCalled();
    });
  });

  it('disables create button for invalid JSON', () => {
    render(<CreateModal isOpen={true} onClose={vi.fn()} onCreate={vi.fn()} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'invalid' } });
    expect(screen.getByText('Create')).toBeDisabled();
  });
});


describe('App', () => {
  it('renders header and new settings button', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      createFetchResponse(mockPaginatedResponse)
    );
    render(<App />);
    expect(screen.getByText('Settings Manager')).toBeInTheDocument();
    expect(screen.getByText('New Settings')).toBeInTheDocument();
  });

  it('fetches and displays settings', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      createFetchResponse(mockPaginatedResponse)
    );
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/"theme": "dark"/)).toBeInTheDocument();
    });
  });

  it('shows empty state when no settings', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      createFetchResponse({ ...mockPaginatedResponse, items: [], total: 0 })
    );
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText('No settings yet')).toBeInTheDocument();
    });
  });

  it('opens create modal', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      createFetchResponse(mockPaginatedResponse)
    );
    render(<App />);
    fireEvent.click(screen.getByText('New Settings'));
    expect(screen.getByText('Create New Settings')).toBeInTheDocument();
  });
});