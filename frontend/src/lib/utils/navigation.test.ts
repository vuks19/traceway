import { describe, expect, it, vi } from 'vitest';

const goto = vi.hoisted(() => vi.fn());
vi.mock('$app/navigation', () => ({ goto }));

import {
	accessibleReturnPath,
	authenticatedLandingPath,
	defaultAuthenticatedPath
} from './landing';
import { gotoHref } from './navigation';

describe('gotoHref', () => {
	it('navigates to a bracketed path instead of throwing', async () => {
		await gotoHref('/a[b]c?returnTo=1', { replaceState: true });

		expect(goto).toHaveBeenCalledWith('/a[b]c?returnTo=1', { replaceState: true });
	});
});

describe('defaultAuthenticatedPath', () => {
	it('opens the first organization when it has multiple projects', () => {
		expect(
			defaultAuthenticatedPath(
				[{ id: 10 }, { id: 20 }],
				[
					{ id: 'other', organizationId: 20 },
					{ id: 'first-a', organizationId: 10 },
					{ id: 'first-b', organizationId: 10 }
				]
			)
		).toBe('/organization?organizationId=10');
	});

	it('opens the project directly when the first organization has one project', () => {
		expect(
			defaultAuthenticatedPath(
				[{ id: 10 }, { id: 20 }],
				[
					{ id: 'other', organizationId: 20 },
					{ id: 'only', organizationId: 10 }
				]
			)
		).toBe('/?projectId=only');
	});

	it('falls back to the first available project, then setup', () => {
		expect(defaultAuthenticatedPath([{ id: 10 }], [{ id: 'other', organizationId: 20 }])).toBe(
			'/?projectId=other'
		);
		expect(defaultAuthenticatedPath([], [])).toBe('/setup');
	});

	it('skips an empty organization when a later membership has projects', () => {
		expect(
			defaultAuthenticatedPath(
				[{ id: 10 }, { id: 20 }],
				[
					{ id: 'second-a', organizationId: 20 },
					{ id: 'second-b', organizationId: 20 }
				]
			)
		).toBe('/organization?organizationId=20');
	});
});

describe('authenticatedLandingPath', () => {
	it('uses the default destination for an absent or root return path', () => {
		const organizations = [{ id: 10 }];
		const projects = [
			{ id: 'one', organizationId: 10 },
			{ id: 'two', organizationId: 10 }
		];

		expect(authenticatedLandingPath(null, organizations, projects)).toBe(
			'/organization?organizationId=10'
		);
		expect(authenticatedLandingPath('/', organizations, projects)).toBe(
			'/organization?organizationId=10'
		);
	});

	it('preserves a safe explicit destination', () => {
		expect(
			authenticatedLandingPath(
				'/issues?projectId=one',
				[{ id: 10 }],
				[{ id: 'one', organizationId: 10 }]
			)
		).toBe('/issues?projectId=one');
		expect(authenticatedLandingPath('/accept-invitation?token=abc', [], [])).toBe(
			'/accept-invitation?token=abc'
		);
	});

	it('ignores a return path naming a project the user cannot open', () => {
		const organizations = [{ id: 20 }];
		const projects = [{ id: 'mine', organizationId: 20 }];

		expect(
			authenticatedLandingPath(
				'%2Fissues%3FprojectId%3Dother%26preset%3D24h',
				organizations,
				projects
			)
		).toBe('/?projectId=mine');
		expect(
			authenticatedLandingPath('/organization?organizationId=10', organizations, projects)
		).toBe('/?projectId=mine');
		expect(
			authenticatedLandingPath('/organization?organizationId=20', organizations, projects)
		).toBe('/organization?organizationId=20');
	});
});

describe('accessibleReturnPath', () => {
	it('falls back to the root for a foreign project or organization', () => {
		const organizations = [{ id: 20 }];
		const projects = [{ id: 'mine', organizationId: 20 }];

		expect(accessibleReturnPath('/logs?projectId=other', organizations, projects)).toBe('/');
		expect(accessibleReturnPath('/setup?organizationId=10', organizations, projects)).toBe('/');
		expect(accessibleReturnPath('/logs?projectId=mine', organizations, projects)).toBe(
			'/logs?projectId=mine'
		);
		expect(accessibleReturnPath('//evil.example', organizations, projects)).toBe('/');
		expect(accessibleReturnPath(null, organizations, projects)).toBe('/');
	});
});
