"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Github, Gitlab, Server, Loader2 } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
  collectGitHubLogs,
  collectGitLabLogs,
  collectJenkinsLogs,
  getJenkinsJobs,
} from "@/lib/services/logs.service"
import type { JenkinsJob } from "@/types/logs.types"
import { RouteGuard } from "@/components/auth/RouteGuard"

function CollectLogsPageContent() {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [jenkinsJobs, setJenkinsJobs] = useState<JenkinsJob[]>([])

  // GitHub state
  const [githubOwner, setGithubOwner] = useState("")
  const [githubRepo, setGithubRepo] = useState("")
  const [githubRunId, setGithubRunId] = useState("")
  const [githubCollectRecent, setGithubCollectRecent] = useState(false)
  const [githubLimit, setGithubLimit] = useState(10)

  // GitLab state
  const [gitlabProjectId, setGitlabProjectId] = useState("")
  const [gitlabPipelineId, setGitlabPipelineId] = useState("")
  const [gitlabCollectRecent, setGitlabCollectRecent] = useState(false)
  const [gitlabLimit, setGitlabLimit] = useState(10)

  // Jenkins state
  const [jenkinsJobName, setJenkinsJobName] = useState("")
  const [jenkinsBuildNumber, setJenkinsBuildNumber] = useState("")
  const [jenkinsCollectRecent, setJenkinsCollectRecent] = useState(false)
  const [jenkinsLimit, setJenkinsLimit] = useState(10)

  useEffect(() => {
    loadJenkinsJobs()
  }, [])

  const loadJenkinsJobs = async () => {
    try {
      const jobs = await getJenkinsJobs()
      setJenkinsJobs(jobs)
    } catch (error) {
      // Silently fail - Jenkins jobs endpoint might not be available
      console.warn("Jenkins jobs not available:", error)
      setJenkinsJobs([])
    }
  }

  const handleGitHubCollect = async (collectRecent: boolean) => {
    if (!collectRecent && (!githubOwner || !githubRepo || !githubRunId)) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please fill in all required fields",
      })
      return
    }

    if (collectRecent && (!githubOwner || !githubRepo)) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Owner and Repository are required",
      })
      return
    }

    try {
      setLoading(true)
      const logs = await collectGitHubLogs({
        owner: githubOwner,
        repo: githubRepo,
        runId: collectRecent ? undefined : parseInt(githubRunId),
        collectRecent,
        limit: githubLimit,
      })

      toast({
        title: "Success",
        description: `Collected ${logs.length} log(s) successfully`,
      })

      router.push("/dashboard/logs")
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to collect logs",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleGitLabCollect = async (collectRecent: boolean) => {
    if (!collectRecent && (!gitlabProjectId || !gitlabPipelineId)) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please fill in all required fields",
      })
      return
    }

    if (collectRecent && !gitlabProjectId) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Project ID is required",
      })
      return
    }

    try {
      setLoading(true)
      const logs = await collectGitLabLogs({
        projectId: collectRecent ? parseInt(gitlabProjectId) : parseInt(gitlabProjectId),
        pipelineId: collectRecent ? undefined : parseInt(gitlabPipelineId),
        collectRecent,
        limit: gitlabLimit,
      })

      toast({
        title: "Success",
        description: `Collected ${logs.length} log(s) successfully`,
      })

      router.push("/dashboard/logs")
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to collect logs",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleJenkinsCollect = async (collectRecent: boolean) => {
    if (!collectRecent && (!jenkinsJobName || !jenkinsBuildNumber)) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please fill in all required fields",
      })
      return
    }

    if (collectRecent && !jenkinsJobName) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Job Name is required",
      })
      return
    }

    try {
      setLoading(true)
      const logs = await collectJenkinsLogs({
        jobName: jenkinsJobName,
        buildNumber: collectRecent ? undefined : parseInt(jenkinsBuildNumber),
        collectRecent,
        limit: jenkinsLimit,
      })

      toast({
        title: "Success",
        description: `Collected ${logs.length} log(s) successfully`,
      })

      router.push("/dashboard/logs")
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to collect logs",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Collect Logs</h1>
        <p className="text-slate-400 mt-1">Manually trigger log collection from CI/CD platforms</p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="github" className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-slate-900/50 border-blue-900/30">
          <TabsTrigger value="github" className="data-[state=active]:bg-blue-600">
            <Github className="w-4 h-4 mr-2" />
            GitHub
          </TabsTrigger>
          <TabsTrigger value="gitlab" className="data-[state=active]:bg-blue-600">
            <Gitlab className="w-4 h-4 mr-2" />
            GitLab
          </TabsTrigger>
          <TabsTrigger value="jenkins" className="data-[state=active]:bg-blue-600">
            <Server className="w-4 h-4 mr-2" />
            Jenkins
          </TabsTrigger>
        </TabsList>

        {/* GitHub Tab */}
        <TabsContent value="github">
          <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-white">GitHub Actions</CardTitle>
              <CardDescription className="text-blue-200/60">
                Collect logs from GitHub Actions workflows
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="github-owner" className="text-slate-200">
                    Repository Owner *
                  </Label>
                  <Input
                    id="github-owner"
                    placeholder="microsoft"
                    value={githubOwner}
                    onChange={(e) => setGithubOwner(e.target.value)}
                    disabled={loading}
                    className="bg-slate-800/50 border-blue-900/30 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="github-repo" className="text-slate-200">
                    Repository Name *
                  </Label>
                  <Input
                    id="github-repo"
                    placeholder="vscode"
                    value={githubRepo}
                    onChange={(e) => setGithubRepo(e.target.value)}
                    disabled={loading}
                    className="bg-slate-800/50 border-blue-900/30 text-white"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="github-recent"
                  checked={githubCollectRecent}
                  onCheckedChange={(checked) => setGithubCollectRecent(checked === true)}
                  disabled={loading}
                />
                <Label htmlFor="github-recent" className="text-slate-200 cursor-pointer">
                  Collect Recent Runs
                </Label>
              </div>

              {!githubCollectRecent && (
                <div className="space-y-2">
                  <Label htmlFor="github-run-id" className="text-slate-200">
                    Workflow Run ID *
                  </Label>
                  <Input
                    id="github-run-id"
                    type="number"
                    placeholder="12345678"
                    value={githubRunId}
                    onChange={(e) => setGithubRunId(e.target.value)}
                    disabled={loading}
                    className="bg-slate-800/50 border-blue-900/30 text-white"
                  />
                </div>
              )}

              {githubCollectRecent && (
                <div className="space-y-2">
                  <Label htmlFor="github-limit" className="text-slate-200">
                    Limit (max 50)
                  </Label>
                  <Input
                    id="github-limit"
                    type="number"
                    min="1"
                    max="50"
                    value={githubLimit}
                    onChange={(e) => setGithubLimit(Math.min(50, Math.max(1, parseInt(e.target.value) || 10)))}
                    disabled={loading}
                    className="bg-slate-800/50 border-blue-900/30 text-white"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={() => handleGitHubCollect(false)}
                  disabled={loading || githubCollectRecent}
                  className="bg-blue-600 hover:bg-blue-500"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Collecting...
                    </>
                  ) : (
                    "Collect Single Run"
                  )}
                </Button>
                <Button
                  onClick={() => handleGitHubCollect(true)}
                  disabled={loading || !githubCollectRecent}
                  variant="outline"
                  className="bg-slate-800/50 border-blue-900/30"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Collecting...
                    </>
                  ) : (
                    "Collect Recent Runs"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* GitLab Tab */}
        <TabsContent value="gitlab">
          <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-white">GitLab CI</CardTitle>
              <CardDescription className="text-blue-200/60">
                Collect logs from GitLab CI pipelines
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="gitlab-project-id" className="text-slate-200">
                  Project ID *
                </Label>
                <Input
                  id="gitlab-project-id"
                  type="number"
                  placeholder="12345"
                  value={gitlabProjectId}
                  onChange={(e) => setGitlabProjectId(e.target.value)}
                  disabled={loading}
                  className="bg-slate-800/50 border-blue-900/30 text-white"
                />
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="gitlab-recent"
                  checked={gitlabCollectRecent}
                  onCheckedChange={(checked) => setGitlabCollectRecent(checked === true)}
                  disabled={loading}
                />
                <Label htmlFor="gitlab-recent" className="text-slate-200 cursor-pointer">
                  Collect Recent Pipelines
                </Label>
              </div>

              {!gitlabCollectRecent && (
                <div className="space-y-2">
                  <Label htmlFor="gitlab-pipeline-id" className="text-slate-200">
                    Pipeline ID *
                  </Label>
                  <Input
                    id="gitlab-pipeline-id"
                    type="number"
                    placeholder="67890"
                    value={gitlabPipelineId}
                    onChange={(e) => setGitlabPipelineId(e.target.value)}
                    disabled={loading}
                    className="bg-slate-800/50 border-blue-900/30 text-white"
                  />
                </div>
              )}

              {gitlabCollectRecent && (
                <div className="space-y-2">
                  <Label htmlFor="gitlab-limit" className="text-slate-200">
                    Limit (max 50)
                  </Label>
                  <Input
                    id="gitlab-limit"
                    type="number"
                    min="1"
                    max="50"
                    value={gitlabLimit}
                    onChange={(e) => setGitlabLimit(Math.min(50, Math.max(1, parseInt(e.target.value) || 10)))}
                    disabled={loading}
                    className="bg-slate-800/50 border-blue-900/30 text-white"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={() => handleGitLabCollect(false)}
                  disabled={loading || gitlabCollectRecent}
                  className="bg-blue-600 hover:bg-blue-500"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Collecting...
                    </>
                  ) : (
                    "Collect Single Pipeline"
                  )}
                </Button>
                <Button
                  onClick={() => handleGitLabCollect(true)}
                  disabled={loading || !gitlabCollectRecent}
                  variant="outline"
                  className="bg-slate-800/50 border-blue-900/30"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Collecting...
                    </>
                  ) : (
                    "Collect Recent Pipelines"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Jenkins Tab */}
        <TabsContent value="jenkins">
          <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-white">Jenkins</CardTitle>
              <CardDescription className="text-blue-200/60">
                Collect logs from Jenkins builds
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="jenkins-job" className="text-slate-200">
                  Job Name *
                </Label>
                {jenkinsJobs.length > 0 ? (
                  <Select
                    value={jenkinsJobName}
                    onValueChange={setJenkinsJobName}
                    disabled={loading}
                  >
                    <SelectTrigger className="bg-slate-800/50 border-blue-900/30 text-white">
                      <SelectValue placeholder="Select a job" />
                    </SelectTrigger>
                    <SelectContent>
                      {jenkinsJobs.map((job) => (
                        <SelectItem key={job.name} value={job.name}>
                          {job.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id="jenkins-job"
                    placeholder="my-job-name"
                    value={jenkinsJobName}
                    onChange={(e) => setJenkinsJobName(e.target.value)}
                    disabled={loading}
                    className="bg-slate-800/50 border-blue-900/30 text-white"
                  />
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="jenkins-recent"
                  checked={jenkinsCollectRecent}
                  onCheckedChange={(checked) => setJenkinsCollectRecent(checked === true)}
                  disabled={loading}
                />
                <Label htmlFor="jenkins-recent" className="text-slate-200 cursor-pointer">
                  Collect Recent Builds
                </Label>
              </div>

              {!jenkinsCollectRecent && (
                <div className="space-y-2">
                  <Label htmlFor="jenkins-build" className="text-slate-200">
                    Build Number *
                  </Label>
                  <Input
                    id="jenkins-build"
                    type="number"
                    placeholder="123"
                    value={jenkinsBuildNumber}
                    onChange={(e) => setJenkinsBuildNumber(e.target.value)}
                    disabled={loading}
                    className="bg-slate-800/50 border-blue-900/30 text-white"
                  />
                </div>
              )}

              {jenkinsCollectRecent && (
                <div className="space-y-2">
                  <Label htmlFor="jenkins-limit" className="text-slate-200">
                    Limit (max 50)
                  </Label>
                  <Input
                    id="jenkins-limit"
                    type="number"
                    min="1"
                    max="50"
                    value={jenkinsLimit}
                    onChange={(e) => setJenkinsLimit(Math.min(50, Math.max(1, parseInt(e.target.value) || 10)))}
                    disabled={loading}
                    className="bg-slate-800/50 border-blue-900/30 text-white"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={() => handleJenkinsCollect(false)}
                  disabled={loading || jenkinsCollectRecent}
                  className="bg-blue-600 hover:bg-blue-500"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Collecting...
                    </>
                  ) : (
                    "Collect Single Build"
                  )}
                </Button>
                <Button
                  onClick={() => handleJenkinsCollect(true)}
                  disabled={loading || !jenkinsCollectRecent}
                  variant="outline"
                  className="bg-slate-800/50 border-blue-900/30"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Collecting...
                    </>
                  ) : (
                    "Collect Recent Builds"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default function CollectLogsPage() {
  return (
    <RouteGuard requireCollect>
      <CollectLogsPageContent />
    </RouteGuard>
  )
}

