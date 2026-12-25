from fastwsp.ground.pick import Decision, Rule, decide, verify_decision

scores = [3, 5, 5, 1]
rule = Rule(0)
assert verify_decision(scores, decide(scores, rule)) == []
# A decision that leaves a tied option out is found.
forged = Decision(rule, 4, 5, [1], 2)
assert verify_decision(scores, forged)
