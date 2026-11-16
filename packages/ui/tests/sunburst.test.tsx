import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SunburstChart, SunburstDataNode } from '../src/components/SunburstChart';

const mockData: SunburstDataNode = {
  name: 'RootFolder',
  path: '/root',
  size_bytes: 104857600,
  is_directory: true,
  children: [
    {
      name: 'SubFolderA',
      path: '/root/SubFolderA',
      size_bytes: 73400320,
      is_directory: true,
      children: [
        {
          name: 'file1.dat',
          path: '/root/SubFolderA/file1.dat',
          size_bytes: 73400320,
          is_directory: false,
        },
      ],
    },
    {
      name: 'file2.dat',
      path: '/root/file2.dat',
      size_bytes: 31457280,
      is_directory: false,
    },
  ],
};

describe('SunburstChart', () => {
  it('renders root breadcrumb and center node name', () => {
    render(<SunburstChart data={mockData} />);

    // Renders both in breadcrumbs and in center hub readout
    const elements = screen.getAllByText('RootFolder');
    expect(elements.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('100.0 MB')).toBeInTheDocument();
  });

  it('invokes onSelectNode callback on sector click', () => {
    const handleSelect = vi.fn();
    render(<SunburstChart data={mockData} onSelectNode={handleSelect} />);

    const sectors = screen.getAllByTestId('sunburst-sector');
    expect(sectors.length).toBe(2);

    fireEvent.click(sectors[0]);
    expect(handleSelect).toHaveBeenCalled();
  });
});
