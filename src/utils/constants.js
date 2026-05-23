/**
 * Application Constants and Enums
 */

const Genders = {
  MALE: 'MALE',
  FEMALE: 'FEMALE',
  OTHER: 'OTHER',
  PREFER_NOT_TO_SAY: 'PREFER_NOT_TO_SAY'
};

const EmploymentTypes = {
  FULL_TIME: 'FULL_TIME',
  PART_TIME: 'PART_TIME',
  CONTRACT: 'CONTRACT',
  INTERN: 'INTERN'
};

const DeactivationReasons = {
  RESIGNED: 'RESIGNED',
  TERMINATED: 'TERMINATED',
  END_OF_CONTRACT: 'END_OF_CONTRACT'
};

const UserRoles = {
  HR_MANAGER: 'HR_MANAGER'
};

module.exports = {
  Genders,
  EmploymentTypes,
  DeactivationReasons,
  UserRoles,
  GENDERS: Object.values(Genders),
  EMPLOYMENT_TYPES: Object.values(EmploymentTypes),
  DEACTIVATION_REASONS: Object.values(DeactivationReasons),
  USER_ROLES: Object.values(UserRoles)
};
