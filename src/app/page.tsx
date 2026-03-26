"use client";

import { fetchPercySnapshots, fetchProject, transformPercyData } from "@/lib/percy-api";
import { useState } from "react";
import { toast } from "react-toastify";

export default function Home() {
  const [buildData, setBuildData] = useState<{
    name: any;
    id: any;
    percyUrl: string;
    diffPercentage: string;
    status: any;
    createdAt: any;
  }[] | null>(null);

  const fetchBuildData = async (token: string, buildUrl: string) => {
    const buildIdMatch = buildUrl.match(/\/builds\/(\d+)/);
    const buildId = buildIdMatch ? buildIdMatch[1] : null;

    if (!token || !buildId) return;

    try {
      // 1. Get Project info for URL building
      const project = await fetchProject(token);
      const projectSlug = project ? project.fullSlug : null;

      // 2. Get Snapshots
      const snapshots = await fetchPercySnapshots(token, buildId);

      // 3. Transform with the slug
      const cleanData = transformPercyData(snapshots, projectSlug);

      setBuildData(cleanData);
    } catch (err) {
      console.error(err);
      throw err
    }
  }

  const downloadCSV = () => {
    if (!buildData || buildData.length === 0) return;

    // Define Headers
    const headers = ["Snapshot Name", "Diff %", "Percy URL", "Created At"];

    // Map data to rows
    const rows = buildData.map(item => [
      `"${item.name}"`, // Wrap in quotes to handle commas in names
      item.diffPercentage,
      item.percyUrl,
      item.createdAt
    ]);

    // Construct CSV String
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");

    // Create Download Link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `percy-report-${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const onSubmit = async (e: any) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const token = formData.get('token') as string;
    const buildUrl = formData.get('buildUrl') as string;

    toast.promise(fetchBuildData(token, buildUrl), {
      pending: "Generating Report...",
      success: "Report Generated!",
      error: "Failed to generate report. Please ensure you are using Read Only Token"
    });
  };

  return (
    <div className="p-6">
      <form onSubmit={onSubmit} className="flex gap-2 w-full items-center justify-between p-4 bg-base-200 rounded-lg mb-6">
        <input type="password" name="token" className="input input-bordered w-full" placeholder="Percy Read Only Token" required />
        <input type="text" name="buildUrl" className="input input-bordered w-full" placeholder="https://percy.io/builds/xxxx" required />
        <button type="submit" className="btn btn-primary">Get Report</button>
      </form>

      {buildData && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold">Snapshot Results ({buildData.length})</h2>
            <button onClick={downloadCSV} className="btn btn-outline btn-success">
              Download CSV
            </button>
          </div>

          <div className="overflow-x-auto border border-base-300">
            <table className="table w-full">
              <thead>
                <tr>
                  <th>Snapshot Name</th>
                  <th>Visual Diff</th>
                  <th>Links</th>
                </tr>
              </thead>
              <tbody>
                {buildData.map((row) => (
                  <tr key={row.id}>
                    <td className="font-medium">{row.name}</td>
                    <td>{row.diffPercentage}</td>
                    <td>
                      <a href={row.percyUrl} target="_blank" rel="noreferrer" className="link link-primary text-sm">
                        View in Percy
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}