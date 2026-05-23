/**
 * Utility to calculate diffs between old and new objects for audit logs.
 *
 * @param {object} oldValue - The original state of the object. Can be null for CREATED actions.
 * @param {object} newValue - The new state of the object.
 * @param {string} action - 'CREATED', 'UPDATED', or 'DELETED'
 * @returns {Array|object} An array of changes or full object depending on action.
 */
function diffCalculator(oldValue, newValue, action) {
  const IGNORED_FIELDS = new Set([
    'id', 'created_at', 'updated_at', 'deleted_at', 
    'createdAt', 'updatedAt', 'employee_code', 'password_hash'
  ]);

  const NUMBER_FIELDS = new Set(['salary_local', 'salary_usd']);

  if (action === 'CREATED') {
    // For CREATED, we capture the initial state.
    const changes = [];
    if (newValue) {
      for (const [key, val] of Object.entries(newValue)) {
        if (!IGNORED_FIELDS.has(key)) {
          changes.push({
            field: key,
            oldValue: null,
            newValue: val
          });
        }
      }
    }
    return changes;
  }

  if (action === 'UPDATED') {
    // For UPDATED, compare fields
    const changes = [];
    if (oldValue && newValue) {
      // Create a set of all keys from both objects
      const allKeys = new Set([...Object.keys(oldValue), ...Object.keys(newValue)]);
      
      for (const key of allKeys) {
        if (IGNORED_FIELDS.has(key)) continue;

        const oldVal = oldValue[key];
        const newVal = newValue[key];
        // Exclude cases where both are falsy/null-ish or empty
        if (oldVal == null && newVal == null) continue;
        if (NUMBER_FIELDS.has(key) && (Number(oldVal) !== Number(newVal))) {
          changes.push({
            field: key,
            oldValue: oldVal !== undefined ? oldVal : null,
            newValue: newVal !== undefined ? newVal : null
          });
        } else if (!NUMBER_FIELDS.has(key) && (oldVal !== newVal)) {
          changes.push({
            field: key,
            oldValue: oldVal !== undefined ? oldVal : null,
            newValue: newVal !== undefined ? newVal : null
          });
        }
      }
    }
    console.log('push', changes);
    return changes;
  }

  if (action === 'DELETED') {
    // For DELETED, we might just log the reason or essential fields, or nothing specifically as changes array.
    // Usually diff for delete is empty or just states it's inactive
    const changes = [];
    if (oldValue && newValue) {
      for (const key of ['is_active', 'deactivation_reason', 'deactivated_on']) {
        if (oldValue[key] !== newValue[key]) {
          changes.push({
            field: key,
            oldValue: oldValue[key],
            newValue: newValue[key]
          });
        }
      }
    }
    return changes;
  }

  return [];
}

module.exports = diffCalculator;
