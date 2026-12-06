export interface LandingOrganization {
	id: number;
}

export interface LandingProject {
	id: string;
	organizationId: number | null;
}

export function safeLocalPath(raw: string | null): string {
	if (!raw) return '/';
	let decoded: string;
	try {
		decoded = decodeURIComponent(raw);
	} catch {
		return '/';
	}
	if (!decoded.startsWith('/') || decoded.startsWith('//') || decoded.startsWith('/\\')) {
		return '/';
	}
	return decoded;
}

export function defaultAuthenticatedPath(
	organizations: LandingOrganization[],
	projects: LandingProject[]
): string {
	const firstOrganization = organizations.find((organization) =>
		projects.some((project) => project.organizationId === organization.id)
	);
	if (firstOrganization) {
		const organizationProjects = projects.filter(
			(project) => project.organizationId === firstOrganization.id
		);
		if (organizationProjects.length > 1) {
			return `/organization?organizationId=${firstOrganization.id}`;
		}
		return `/?projectId=${organizationProjects[0].id}`;
	}

	return projects[0] ? `/?projectId=${projects[0].id}` : '/setup';
}

// A return path can outlive the session that saved it: logging out keeps the page in
// returnTo, and the next login may be another account. A path naming a project or an
// organization this user cannot open would only answer 403, so it falls back to '/'.
export function accessibleReturnPath(
	returnTo: string | null,
	organizations: LandingOrganization[],
	projects: LandingProject[]
): string {
	const path = safeLocalPath(returnTo);
	if (path === '/') return path;
	const params = new URL(path, 'http://localhost').searchParams;
	const projectId = params.get('projectId');
	if (projectId && !projects.some((project) => project.id === projectId)) {
		return '/';
	}
	const organizationId = params.get('organizationId');
	if (
		organizationId &&
		!organizations.some((organization) => String(organization.id) === organizationId)
	) {
		return '/';
	}
	return path;
}

export function authenticatedLandingPath(
	returnTo: string | null,
	organizations: LandingOrganization[],
	projects: LandingProject[]
): string {
	const requestedPath = accessibleReturnPath(returnTo, organizations, projects);
	return requestedPath === '/' ? defaultAuthenticatedPath(organizations, projects) : requestedPath;
}
