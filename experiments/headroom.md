# Headroom experiments

A: RTK on, Headroom off. B: RTK on, Headroom on, timeout 3000 ms. C: same as B but timeout 10000 ms. Other Token Saver options off.

B: 5 completed compression requests, 521 tokens before, 485 after, 36 saved (6.9%). Router logs show one timeout and payload reduction around 0.1–0.2%.
C: 6 additional compression requests and 54 additional saved tokens. Session cumulative savings: 90 tokens (5.3%); maximum recorded latency 5700 ms. No new timeout visible in the provided C log. An earlier EBADF error remains unresolved.

C consumed 40.10% fewer total tokens than B but 61.38% more than A (operator-reported percentages; recompute from dataset). The current daily-use recommendation is RTK on and Headroom off. Preserve Headroom for larger-context experiments. No causal claim.
