/**
 * Fetches project details to get organization and project slugs.
 * Requires the project-specific Percy Token.
 */
export async function fetchProject(token: string) {
    try {
      const response = await fetch(`https://percy.io/api/v1/projects`, {
        method: 'GET',
        headers: {
          'Authorization': `Token token=${token}`,
          'Content-Type': 'application/vnd.api+json'
        }
      });
  
      if (!response.ok) {
        throw new Error(`Percy Project API error: ${response.status}`);
      }
  
      const json = await response.json();
      // The API returns an array of projects associated with the token.
      // Usually, a project token only sees its own project.
      const project = json.data; 
      
      return {
        slug: project.attributes.slug,
        // We extract the organization slug from the relationships or links if available
        // Note: In some API versions, the org slug is part of the project slug "org/project"
        fullSlug: project.attributes['full-slug']
      };
    } catch (error) {
      console.error("Failed to fetch Percy project:", error);
      return null;
    }
  }
  
  export async function fetchPercySnapshots(token: string, buildId: string) {
    let allSnapshots: any[] = [];
    let cursor: string | null = null;
    const limit = 30;
  
    try {
      while (true) {
        const queryParams = new URLSearchParams({
          build_id: buildId,
          'page[limit]': limit.toString(),
        });
        if (cursor) queryParams.append('page[cursor]', cursor);
  
        const url = `https://percy.io/api/v1/snapshots?${queryParams.toString()}`;
        const response = await fetch(url, {
          headers: {
            'Authorization': `Token token=${token}`,
            'Content-Type': 'application/vnd.api+json'
          }
        });
  
        if (!response.ok) throw new Error(`Error: ${response.status}`);
  
        const json = await response.json();
        const snapshots = json.data;
  
        if (!snapshots || snapshots.length === 0) break;
        allSnapshots = allSnapshots.concat(snapshots);
        cursor = snapshots[snapshots.length - 1].id;
        if (snapshots.length < limit) break;
      }
      return allSnapshots;
    } catch (error) {
      console.error("Failed to fetch snapshots:", error);
      throw error;
    }
  }
  
  /**
   * Transforms data and builds the deep-link URL
   */
  export function transformPercyData(snapshots: any[], projectSlug: string) {
    if(!projectSlug) throw new Error("Project Slug Missing");
    return snapshots.map(snapshot => {
      const { id, attributes, relationships } = snapshot;
      const buildId = relationships.build?.data?.id;
  
      // Constructing: https://percy.io/<slug>/builds/<build_id>/changed/<snapshot_id>
      // If projectSlug is "org/project-name", it fits the requested format perfectly.
      const percyUrl = `https://percy.io/${projectSlug}/builds/${buildId}/changed/${id}`
  
      return {
        name: attributes.name,
        id: id,
        percyUrl: percyUrl,
        diffPercentage: attributes['diff-ratio'] 
          ? (attributes['diff-ratio'] * 100).toFixed(2) + '%' 
          : '0.00%',
        aiDiffPercentage: attributes['ai-diff-ratio']
          ? (attributes['ai-diff-ratio'] * 100).toFixed(2) + '%'
          : '0.00%',
        status: attributes['review-state'],
        createdAt: new Date(attributes['created-at']).toLocaleString()
      };
    });
  }