const diffCalculator = require('../../../src/utils/diffCalculator');

describe('Diff Calculator Utility', () => {
  it('should return initial state for CREATED action excluding ignored fields', () => {
    const newValue = {
      id: '123',
      first_name: 'John',
      last_name: 'Doe',
      created_at: new Date(),
      employee_code: 'EMP-1'
    };

    const changes = diffCalculator(null, newValue, 'CREATED');

    expect(changes).toEqual([
      { field: 'first_name', oldValue: null, newValue: 'John' },
      { field: 'last_name', oldValue: null, newValue: 'Doe' }
    ]);
  });

  it('should calculate diffs correctly for UPDATED action', () => {
    const oldValue = {
      id: '123',
      first_name: 'John',
      last_name: 'Doe',
      salary_usd: 5000,
      city: 'New York'
    };

    const newValue = {
      id: '123',
      first_name: 'Johnny',
      last_name: 'Doe',
      salary_usd: 6000,
      city: 'New York', // unchanged
      country: 'USA' // new field
    };

    const changes = diffCalculator(oldValue, newValue, 'UPDATED');

    expect(changes).toEqual(expect.arrayContaining([
      { field: 'first_name', oldValue: 'John', newValue: 'Johnny' },
      { field: 'salary_usd', oldValue: 5000, newValue: 6000 },
      { field: 'country', oldValue: null, newValue: 'USA' }
    ]));
    expect(changes.length).toBe(3);
  });

  it('should track deactivation fields for DELETED action', () => {
    const oldValue = {
      is_active: true,
      deactivation_reason: null,
      deactivated_on: null
    };

    const newValue = {
      is_active: false,
      deactivation_reason: 'RESIGNED',
      deactivated_on: '2026-05-22'
    };

    const changes = diffCalculator(oldValue, newValue, 'DELETED');

    expect(changes).toEqual(expect.arrayContaining([
      { field: 'is_active', oldValue: true, newValue: false },
      { field: 'deactivation_reason', oldValue: null, newValue: 'RESIGNED' },
      { field: 'deactivated_on', oldValue: null, newValue: '2026-05-22' }
    ]));
  });
});
