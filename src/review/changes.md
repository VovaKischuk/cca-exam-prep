# Corrections just applied to the encyclopedia (authoritative; questions must not contradict them)
1. Agentic loop: continue while stop_reason == "tool_use"; pause_turn = send assistant content back and continue; end_turn = normal completion; max_tokens / refusal / model_context_window_exceeded handled separately (not "done"). Never exit by parsing text or using an iteration cap as the primary stop.
2. Subagent tool is "Agent" (renamed from "Task" in v2.1.63; Task still an alias). Agent itself needs no approval; tools that subagents use must be allowed (allowedTools / hooks / can_use_tool). AgentDefinition.tools only restricts, does not auto-approve. allowedTools only pre-approves, does not restrict.
3. Hooks are deterministic only if the guard itself is correct and doesn't crash; by default a callback exception does NOT block the action. Matchers made of letters/digits/_ are exact strings; MCP tools are named mcp__<server>__<tool>.
4. PostToolUse can replace tool output (hookSpecificOutput.updatedMCPToolOutput for MCP); additionalContext only appends. Exit code 2 blocks in PreToolUse; in PostToolUse it blocks nothing (tool already ran).
5. Claude Code hooks types: command, http, mcp_tool, prompt, agent (not only shell).
6. Real API 2026: forced tool_choice ("any"/{"type":"tool"}) returns 400 on Opus 5.5, Sonnet 5.5, Fable 5.1/5.2, Mythos 5.1/5.2 and with manual thinking; there use auto + strict:true or output_config.format. EXAM LOGIC still: tool_use + forced tool_choice is the correct answer for guaranteed structured output. Questions keyed to forced tool_choice are FINE.
7. Structured outputs strict mode: additionalProperties:false on every object; no recursion/oneOf/not; minimum/maxLength not guaranteed; still need semantic validation.
8. temperature/top_p/top_k non-default return 400 on Opus 4.7+ and Claude 5; temperature 0 never guarantees schema/consistency — always a wrong option.
9. Prompt caching: reads 0.1× by default (cheaper on some 5.x); writes 1.25× (5m)/2× (1h); max 4 breakpoints; prefix below a model-specific minimum is silently not cached.
10. Self-reported confidence must be calibrated on a labeled validation set before routing; raw confidence is not a criterion.
11. errorCategory / isRetryable are exam-guide conventions placed in the tool result content, not MCP spec fields (spec has isError only). MCP: protocol errors (unknown tool, malformed request) = JSON-RPC error; execution errors incl. input validation and business rules = isError:true result. Messages API own tools: tool_result with is_error:true.
12. Tool design: split ambiguous/overlapping tools; consolidating same-resource CRUD into one tool with an action param is also legitimate.
13. disable_parallel_tool_use is a field inside tool_choice.
14. /memory opens/edits memory files; /context all shows which memory files are actually loaded (first diagnostic step).
15. Auto memory ("remember X") is machine-local (~/.claude/projects/<p>/memory/MEMORY.md), not shared via git; team rules belong in project CLAUDE.md or .claude/rules/.
16. CLI: -c/--continue = latest session in directory; -r/--resume <id|name> = specific session. --disallowedTools bare name removes tool from context; scoped rule (Bash(rm *)) only blocks matching calls. --tools restricts the set.
17. API errors retryable: 429, 500, 529, 408/409/504 with backoff and retry-after; 400/401/403/404/413 not retryable without fixing. Spend-cap 429 won't heal.
18. Thinking: adaptive + effort on new models; budget_tokens 400 on 4.7+; prefill 400 on 4.6+.
19. API-level context editing and server-side compaction exist for long agent loops; case facts block still kept separately.
