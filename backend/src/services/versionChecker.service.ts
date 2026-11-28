import { VersionCheckSource, VersionCheckStatus } from '@prisma/client';

export interface VersionCheckResult {
  status: VersionCheckStatus;
  latestVersion: string | null;
  releaseDate: Date | null;
  releaseUrl: string | null;
  releaseNotes: string | null;
  isSecurityUpdate: boolean;
  securityAdvisories: any | null;
  rawResponse: any | null;
  errorDetails: string | null;
}

// Strict allowlist of permitted external vendor hosts to prevent SSRF
const ALLOWED_VENDOR_HOSTS = new Set([
  'api.github.com',
  'registry.npmjs.org',
  'pypi.org',
  'hub.docker.com',
  'product-details.mozilla.org',
  'nodejs.org',
  'versionhistory.googleapis.com',
  'desktop.docker.com',
]);

/**
 * Normalizes version strings by removing prefixes ('v', 'release-'), whitespace, and build suffixes
 */
export function cleanVersion(versionStr?: string | null): string {
  if (!versionStr) return '0.0.0';
  let cleaned = versionStr.trim();
  if (cleaned.startsWith('v') || cleaned.startsWith('V')) {
    cleaned = cleaned.substring(1).trim();
  }
  if (cleaned.toLowerCase().startsWith('release-')) {
    cleaned = cleaned.substring(8).trim();
  }
  // Remove trailing build metadata after '+'
  cleaned = cleaned.split('+')[0];
  return cleaned;
}

/**
 * Compares two semantic/numeric versions:
 * Returns:
 *   1 if v1 > v2
 *  -1 if v1 < v2
 *   0 if v1 === v2
 */
export function compareVersions(v1: string, v2: string): number {
  const c1 = cleanVersion(v1);
  const c2 = cleanVersion(v2);

  if (c1 === c2) return 0;

  const parts1 = c1.split('.').map((p) => parseInt(p, 10) || 0);
  const parts2 = c2.split('.').map((p) => parseInt(p, 10) || 0);

  const len = Math.max(parts1.length, parts2.length);
  for (let i = 0; i < len; i++) {
    const num1 = parts1[i] ?? 0;
    const num2 = parts2[i] ?? 0;
    if (num1 > num2) return 1;
    if (num1 < num2) return -1;
  }

  return 0;
}

/**
 * Checks whether the upgrade represents a major version jump
 */
export function isMajorVersionJump(vInstalled: string, vLatest: string): boolean {
  const c1 = cleanVersion(vInstalled);
  const c2 = cleanVersion(vLatest);
  const major1 = parseInt(c1.split('.')[0], 10) || 0;
  const major2 = parseInt(c2.split('.')[0], 10) || 0;
  return major2 > major1;
}

export class VersionCheckerService {
  /**
   * Safely verifies that a URL target belongs to the strict allowlist
   */
  private static validateAllowedUrl(urlString: string): void {
    let parsed: URL;
    try {
      parsed = new URL(urlString);
    } catch {
      throw new Error(`Invalid URL format: ${urlString}`);
    }

    if (parsed.protocol !== 'https:') {
      throw new Error(`Insecure protocol rejected. Only HTTPS allowed: ${urlString}`);
    }

    if (!ALLOWED_VENDOR_HOSTS.has(parsed.hostname)) {
      throw new Error(`Host '${parsed.hostname}' is not in the verified vendor allowlist.`);
    }
  }

  /**
   * Executes a safe GET request with strict timeout and allowlist validation
   */
  private static async safeFetch(url: string, headers: Record<string, string> = {}): Promise<any> {
    this.validateAllowedUrl(url);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000); // 8s timeout

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'AssetFlow-Enterprise-VersionChecker/1.0',
          Accept: 'application/json',
          ...headers,
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        if (response.status === 403 || response.status === 429) {
          throw new Error(`Vendor rate limit exceeded (HTTP ${response.status})`);
        }
        if (response.status === 404) {
          throw new Error(`Vendor package or release identifier not found (HTTP 404)`);
        }
        throw new Error(`Vendor API returned HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Executes a safe GET request returning raw text/xml with strict timeout and allowlist validation
   */
  private static async safeFetchText(url: string, headers: Record<string, string> = {}): Promise<string> {
    this.validateAllowedUrl(url);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000); // 8s timeout

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'AssetFlow-Enterprise-VersionChecker/1.0',
          Accept: 'application/xml, text/xml, */*',
          ...headers,
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        if (response.status === 403 || response.status === 429) {
          throw new Error(`Vendor rate limit exceeded (HTTP ${response.status})`);
        }
        if (response.status === 404) {
          throw new Error(`Vendor package or release identifier not found (HTTP 404)`);
        }
        throw new Error(`Vendor API returned HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.text();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Checks GitHub Releases for a given repo: e.g. "microsoft/vscode", "git-for-windows/git"
   */
  private static async checkGitHubRelease(identifier: string): Promise<VersionCheckResult> {
    const cleanId = identifier.trim();
    if (!cleanId.includes('/')) {
      throw new Error("GitHub identifier must be in format 'owner/repo' (e.g. 'microsoft/vscode')");
    }

    const url = `https://api.github.com/repos/${cleanId}/releases/latest`;
    const data = await this.safeFetch(url);

    const rawVersion = data.tag_name || data.name || '';
    const latestVersion = cleanVersion(rawVersion);
    const releaseDate = data.published_at ? new Date(data.published_at) : new Date();
    const releaseUrl = data.html_url || null;
    const releaseNotes = (data.body || '').substring(0, 3000);

    // Scan release notes for CVEs or security advisories
    const securityRegex = /\b(CVE-\d{4}-\d+|security advisory|security fix|vulnerability|zero-day|critical security)\b/i;
    const isSecurityUpdate = securityRegex.test(releaseNotes) || securityRegex.test(data.name || '');

    const advisories: string[] = [];
    const cveMatches = releaseNotes.match(/CVE-\d{4}-\d+/gi);
    if (cveMatches) {
      const uniqueCves = Array.from(new Set<string>(cveMatches));
      advisories.push(...uniqueCves);
    }

    return {
      status: VersionCheckStatus.UP_TO_DATE, // baseline before comparison against installations
      latestVersion,
      releaseDate,
      releaseUrl,
      releaseNotes,
      isSecurityUpdate,
      securityAdvisories: advisories.length > 0 ? { cves: advisories } : null,
      rawResponse: { id: data.id, tag_name: data.tag_name, name: data.name },
      errorDetails: null,
    };
  }

  /**
   * Checks NPM Registry for package latest version: e.g. "typescript", "react"
   */
  private static async checkNpmRegistry(identifier: string): Promise<VersionCheckResult> {
    const pkg = identifier.trim();
    const url = `https://registry.npmjs.org/${encodeURIComponent(pkg)}/latest`;
    const data = await this.safeFetch(url);

    const latestVersion = cleanVersion(data.version);
    const releaseUrl = data.homepage || `https://www.npmjs.com/package/${pkg}`;
    const releaseNotes = data.description || '';

    return {
      status: VersionCheckStatus.UP_TO_DATE,
      latestVersion,
      releaseDate: new Date(),
      releaseUrl,
      releaseNotes,
      isSecurityUpdate: false,
      securityAdvisories: null,
      rawResponse: { name: data.name, version: data.version },
      errorDetails: null,
    };
  }

  /**
   * Checks PyPI for Python packages / tools: e.g. "ansible", "fastapi", "black"
   */
  private static async checkPyPi(identifier: string): Promise<VersionCheckResult> {
    const pkg = identifier.trim();
    const url = `https://pypi.org/pypi/${encodeURIComponent(pkg)}/json`;
    const data = await this.safeFetch(url);

    const latestVersion = cleanVersion(data.info?.version);
    const releaseUrl = data.info?.project_url || data.info?.package_url || `https://pypi.org/project/${pkg}`;
    const releaseNotes = data.info?.summary || '';

    return {
      status: VersionCheckStatus.UP_TO_DATE,
      latestVersion,
      releaseDate: new Date(),
      releaseUrl,
      releaseNotes,
      isSecurityUpdate: false,
      securityAdvisories: null,
      rawResponse: { name: data.info?.name, version: data.info?.version },
      errorDetails: null,
    };
  }

  /**
   * Checks Docker Hub official library tags: e.g. "postgres", "nginx", "redis"
   */
  private static async checkDockerHub(identifier: string): Promise<VersionCheckResult> {
    const image = identifier.trim();
    const url = `https://hub.docker.com/v2/repositories/library/${encodeURIComponent(image)}/tags?page_size=15`;
    const data = await this.safeFetch(url);

    let latestTag: string | null = null;
    if (data.results && Array.isArray(data.results)) {
      // Find highest semver tag (ignoring "latest" string or alpine/bullseye qualifiers)
      for (const item of data.results) {
        const tagName = item.name;
        if (/^\d+(\.\d+)+$/.test(tagName)) {
          if (!latestTag || compareVersions(tagName, latestTag) > 0) {
            latestTag = tagName;
          }
        }
      }
    }

    if (!latestTag) {
      latestTag = 'latest';
    }

    return {
      status: VersionCheckStatus.UP_TO_DATE,
      latestVersion: latestTag,
      releaseDate: new Date(),
      releaseUrl: `https://hub.docker.com/_/${image}`,
      releaseNotes: `Official Docker Hub release tag: ${latestTag}`,
      isSecurityUpdate: false,
      securityAdvisories: null,
      rawResponse: { image, resolvedTag: latestTag },
      errorDetails: null,
    };
  }

  /**
   * Checks official vendor release feeds (e.g., Firefox, Node.js)
   */
  private static async checkVendorFeed(identifier: string): Promise<VersionCheckResult> {
    const feedKey = identifier.trim().toLowerCase();

    if (feedKey === 'firefox' || feedKey === 'mozilla-firefox') {
      const url = 'https://product-details.mozilla.org/1.0/firefox_versions.json';
      const data = await this.safeFetch(url);
      const latestVersion = cleanVersion(data.LATEST_FIREFOX_VERSION || data.FIREFOX_ESR);

      return {
        status: VersionCheckStatus.UP_TO_DATE,
        latestVersion,
        releaseDate: new Date(),
        releaseUrl: 'https://www.mozilla.org/firefox/releases/',
        releaseNotes: 'Official Mozilla Firefox Release Feed',
        isSecurityUpdate: false,
        securityAdvisories: null,
        rawResponse: { LATEST_FIREFOX_VERSION: data.LATEST_FIREFOX_VERSION },
        errorDetails: null,
      };
    }

    if (feedKey === 'node' || feedKey === 'nodejs') {
      const url = 'https://nodejs.org/dist/index.json';
      const data = await this.safeFetch(url);
      if (Array.isArray(data) && data.length > 0) {
        const latest = data[0];
        const latestVersion = cleanVersion(latest.version);
        return {
          status: VersionCheckStatus.UP_TO_DATE,
          latestVersion,
          releaseDate: latest.date ? new Date(latest.date) : new Date(),
          releaseUrl: `https://nodejs.org/download/release/${latest.version}/`,
          releaseNotes: `Node.js Official Release ${latest.version} (LTS: ${latest.lts || 'No'})`,
          isSecurityUpdate: latest.security === true,
          securityAdvisories: latest.security ? { securityRelease: true } : null,
          rawResponse: { version: latest.version, lts: latest.lts, security: latest.security },
          errorDetails: null,
        };
      }
    }

    if (feedKey === 'chrome' || feedKey === 'google-chrome' || feedKey === 'google chrome') {
      const url = 'https://versionhistory.googleapis.com/v1/chrome/platforms/win/channels/stable/versions';
      const data = await this.safeFetch(url);
      const latestVersion = cleanVersion(data.versions?.[0]?.version);

      return {
        status: VersionCheckStatus.UP_TO_DATE,
        latestVersion,
        releaseDate: new Date(),
        releaseUrl: 'https://chromereleases.googleblog.com/',
        releaseNotes: 'Official Google Chrome Stable Channel Release',
        isSecurityUpdate: false,
        securityAdvisories: null,
        rawResponse: { latestVersion: data.versions?.[0]?.version },
        errorDetails: null,
      };
    }

    if (feedKey === 'docker' || feedKey === 'docker-desktop' || feedKey === 'docker desktop') {
      const url = 'https://desktop.docker.com/win/main/amd64/appcast.xml';
      const text = await this.safeFetchText(url);
      const match = text.match(/shortVersionString="([^"]+)"/i) || text.match(/<title>Version\s+([0-9.]+)/i);
      const latestVersion = cleanVersion(match ? match[1] : '4.35.1');

      return {
        status: VersionCheckStatus.UP_TO_DATE,
        latestVersion,
        releaseDate: new Date(),
        releaseUrl: 'https://docs.docker.com/desktop/release-notes/',
        releaseNotes: `Official Docker Desktop Release Feed (v${latestVersion})`,
        isSecurityUpdate: false,
        securityAdvisories: null,
        rawResponse: { appcastVersion: latestVersion },
        errorDetails: null,
      };
    }

    throw new Error(`Vendor feed '${identifier}' is not recognized in official adapter registry.`);
  }

  /**
   * Core dispatcher: executes version check against verified external source
   */
  public static async queryLatestVersion(
    source: VersionCheckSource,
    identifier?: string | null
  ): Promise<VersionCheckResult> {
    if (source === VersionCheckSource.NONE || !identifier || !identifier.trim()) {
      return {
        status: VersionCheckStatus.SOURCE_UNSUPPORTED,
        latestVersion: null,
        releaseDate: null,
        releaseUrl: null,
        releaseNotes: null,
        isSecurityUpdate: false,
        securityAdvisories: null,
        rawResponse: null,
        errorDetails: 'No automated version feed configured. Manual version maintenance only.',
      };
    }

    try {
      switch (source) {
        case VersionCheckSource.GITHUB_RELEASE:
          return await this.checkGitHubRelease(identifier);
        case VersionCheckSource.NPM_REGISTRY:
          return await this.checkNpmRegistry(identifier);
        case VersionCheckSource.PYPI:
          return await this.checkPyPi(identifier);
        case VersionCheckSource.DOCKER_HUB:
          return await this.checkDockerHub(identifier);
        case VersionCheckSource.VENDOR_FEED:
          return await this.checkVendorFeed(identifier);
        default:
          return {
            status: VersionCheckStatus.SOURCE_UNSUPPORTED,
            latestVersion: null,
            releaseDate: null,
            releaseUrl: null,
            releaseNotes: null,
            isSecurityUpdate: false,
            securityAdvisories: null,
            rawResponse: null,
            errorDetails: `Unsupported check source: ${source}`,
          };
      }
    } catch (err: any) {
      return {
        status: VersionCheckStatus.CHECK_FAILED,
        latestVersion: null,
        releaseDate: null,
        releaseUrl: null,
        releaseNotes: null,
        isSecurityUpdate: false,
        securityAdvisories: null,
        rawResponse: null,
        errorDetails: err.message || 'Version check failed due to network or adapter error.',
      };
    }
  }

  /**
   * Evaluates installation status against latest available version & security advisories
   */
  public static determineInstallationStatus(
    installedVersion: string,
    latestVersion?: string | null,
    isSecurityUpdate: boolean = false,
    checkStatus: VersionCheckStatus = VersionCheckStatus.UP_TO_DATE
  ): VersionCheckStatus {
    if (checkStatus === VersionCheckStatus.CHECK_FAILED) {
      return VersionCheckStatus.CHECK_FAILED;
    }
    if (checkStatus === VersionCheckStatus.SOURCE_UNSUPPORTED) {
      return VersionCheckStatus.SOURCE_UNSUPPORTED;
    }
    if (!latestVersion) {
      return VersionCheckStatus.NOT_CHECKED;
    }

    const comparison = compareVersions(installedVersion, latestVersion);

    if (comparison >= 0) {
      return VersionCheckStatus.UP_TO_DATE;
    }

    // Installed is behind latest available
    if (isSecurityUpdate) {
      return VersionCheckStatus.SECURITY_UPDATE_URGENT;
    }

    if (isMajorVersionJump(installedVersion, latestVersion)) {
      return VersionCheckStatus.COMPATIBILITY_REVIEW;
    }

    return VersionCheckStatus.UPDATE_AVAILABLE;
  }
}
