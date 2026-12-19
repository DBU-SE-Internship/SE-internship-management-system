import type { DbuCriterionKey } from '../types/supervisor.types';

export interface RubricRowConfig {
  key: DbuCriterionKey;
  label: string;
  description: string;
  maxWeight: number;
}

export const GENERAL_CRITERIA: ReadonlyArray<RubricRowConfig> = [
  {
    key: 'ethicalBehavior',
    label: 'Ethical Behavior',
    description:
      'Takes responsibility for personal behavior and makes decisions to the best interest of Company and its stakeholders.',
    maxWeight: 5,
  },
  {
    key: 'reliability',
    label: 'Reliability',
    description: 'Is punctual and does not need to be managed at every step.',
    maxWeight: 5,
  },
  {
    key: 'dedication',
    label: 'Dedication',
    description:
      'Does whatever it takes in time and effort to complete the job.',
    maxWeight: 5,
  },
  {
    key: 'effectiveCommunication',
    label: 'Effective Communication & Teamwork',
    description: 'Effective communication and teamwork skills of the intern.',
    maxWeight: 5,
  },
  {
    key: 'teamCooperation',
    label: 'Team Cooperation',
    description:
      'Works efficiently as a member of a team and cooperates with organizational procedures.',
    maxWeight: 5,
  },
];

export const PERSONAL_CRITERIA: ReadonlyArray<RubricRowConfig> = [
  {
    key: 'professionalTools',
    label: 'Ability to Use Professional Tools',
    description:
      'Hardware, software, new Software Development Platforms, etc.',
    maxWeight: 5,
  },
  {
    key: 'taskCompletion',
    label: 'Ability to Successfully Complete a Given Task',
    description: 'Completes assigned workplace tasks independently and cleanly.',
    maxWeight: 5,
  },
  {
    key: 'problemSolving',
    label: 'Ability to Identify & Solve Software Engineering Problems',
    description: 'Diagnoses issues and applies sound engineering solutions.',
    maxWeight: 5,
  },
  {
    key: 'professionalDevelopment',
    label: 'Professional Development Displayed',
    description: 'Growth in engineering practices throughout the internship.',
    maxWeight: 5,
  },
  {
    key: 'innovationAwareness',
    label: 'Entrepreneurship, Innovation & Sustainability Awareness',
    description:
      'Awareness in project management, risk management, and change management.',
    maxWeight: 5,
  },
];

export const PROFESSIONAL_CRITERIA: ReadonlyArray<RubricRowConfig> = [
  {
    key: 'technicalSkills',
    label: 'Technical Skills',
    description: 'Applied software engineering technical competence.',
    maxWeight: 5,
  },
  {
    key: 'organizationalSkills',
    label: 'Organizational Skills',
    description: 'Work planning, time organization, and structured execution.',
    maxWeight: 5,
  },
  {
    key: 'timelyProjectDelivery',
    label: 'Project Completion & Task Delivery on Time',
    description: 'Delivering milestones and assigned tasks on schedule.',
    maxWeight: 15,
  },
  {
    key: 'projectQuality',
    label: 'Quality of the Project',
    description: 'Overall engineering quality of the project developed.',
    maxWeight: 25,
  },
];

export const ALL_CRITERIA: ReadonlyArray<RubricRowConfig> = [
  ...GENERAL_CRITERIA,
  ...PERSONAL_CRITERIA,
  ...PROFESSIONAL_CRITERIA,
];
