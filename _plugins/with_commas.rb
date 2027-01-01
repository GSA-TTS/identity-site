# frozen_string_literal: true

module Jekyll
  module WithCommas
    # 1234567 => "1,234,567"
    def with_commas(number)
      number.to_s.gsub(/(\d)(?=(\d{3})+$)/, '\\1,')
    end
  end
end

Liquid::Template.register_filter(Jekyll::WithCommas)
